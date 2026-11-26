package com.avi.hotelbooking.service;

import com.avi.hotelbooking.dto.BookingRequest;
import com.avi.hotelbooking.dto.BookingResponse;
import com.avi.hotelbooking.entity.Booking;
import com.avi.hotelbooking.entity.BookingStatus;
import com.avi.hotelbooking.entity.Hotel;
import com.avi.hotelbooking.exception.BookingException;
import com.avi.hotelbooking.exception.NotFoundException;
import com.avi.hotelbooking.repository.BookingRepository;
import com.avi.hotelbooking.repository.HotelRepository;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private static final String REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final HotelRepository hotelRepository;
    private final PricingService pricingService;
    private final AvailabilityService availabilityService;
    private final Clock clock;

    public BookingService(BookingRepository bookingRepository,
                          HotelRepository hotelRepository,
                          PricingService pricingService,
                          AvailabilityService availabilityService,
                          Clock clock) {
        this.bookingRepository = bookingRepository;
        this.hotelRepository = hotelRepository;
        this.pricingService = pricingService;
        this.availabilityService = availabilityService;
        this.clock = clock;
    }

    @Transactional
    public BookingResponse create(BookingRequest request) {
        pricingService.validateStay(request.checkIn(), request.checkOut());

        // Lock the hotel row so two users booking the last room are processed one at a time.
        Hotel hotel = hotelRepository.findByIdForUpdate(request.hotelId())
                .orElseThrow(() -> new NotFoundException("Hotel not found"));

        long nights = pricingService.calculateNights(request.checkIn(), request.checkOut());
        availabilityService.reserve(hotel, request.checkIn(), request.checkOut());

        Booking booking = new Booking();
        booking.setReference(generateReference());
        booking.setHotel(hotel);
        booking.setGuestName(request.guestName().trim());
        booking.setGuestEmail(request.guestEmail().trim().toLowerCase());
        booking.setCheckIn(request.checkIn());
        booking.setCheckOut(request.checkOut());
        booking.setNights((int) nights);
        booking.setTotalAmount(pricingService.calculateTotal(hotel.getPricePerNight(), nights));

        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public BookingResponse lookup(String reference, String email) {
        return toResponse(bookingRepository.findByReferenceAndEmail(normalize(reference), email.trim())
                .orElseThrow(this::notFound));
    }

    @Transactional
    public BookingResponse cancel(String reference, String email) {
        Booking booking = bookingRepository.findForUpdate(normalize(reference), email.trim())
                .orElseThrow(this::notFound);

        hotelRepository.findByIdForUpdate(booking.getHotel().getId());

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BookingException(HttpStatus.CONFLICT, "This booking is already cancelled");
        }
        if (booking.getCheckIn().isBefore(LocalDate.now(clock))) {
            throw new BookingException(HttpStatus.BAD_REQUEST,
                    "This stay has already started and can no longer be cancelled");
        }

        availabilityService.release(booking.getHotel().getId(), booking.getCheckIn(), booking.getCheckOut());
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(LocalDateTime.now(clock));
        return toResponse(booking);
    }

    private NotFoundException notFound() {
        return new NotFoundException("No booking found for that reference and email");
    }

    private String normalize(String reference) {
        return reference.trim().toUpperCase();
    }

    private String generateReference() {
        String ref;
        do {
            StringBuilder sb = new StringBuilder("HB-");
            for (int i = 0; i < 8; i++) {
                sb.append(REF_CHARS.charAt(random.nextInt(REF_CHARS.length())));
            }
            ref = sb.toString();
        } while (bookingRepository.existsByReference(ref));
        return ref;
    }

    private BookingResponse toResponse(Booking b) {
        return new BookingResponse(b.getReference(), b.getHotel().getId(), b.getHotel().getName(),
                b.getHotel().getCity(), b.getGuestName(), b.getGuestEmail(), b.getCheckIn(), b.getCheckOut(),
                b.getNights(), b.getTotalAmount(), b.getStatus().name(), b.getCreatedAt());
    }
}