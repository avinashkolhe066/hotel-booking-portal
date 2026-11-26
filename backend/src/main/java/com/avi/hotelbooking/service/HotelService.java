package com.avi.hotelbooking.service;

import com.avi.hotelbooking.dto.AvailabilityResponse;
import com.avi.hotelbooking.dto.HotelResponse;
import com.avi.hotelbooking.entity.Hotel;
import com.avi.hotelbooking.exception.BookingException;
import com.avi.hotelbooking.exception.NotFoundException;
import com.avi.hotelbooking.repository.HotelRepository;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HotelService {

    private final HotelRepository hotelRepository;
    private final AvailabilityService availabilityService;
    private final PricingService pricingService;

    public HotelService(HotelRepository hotelRepository,
                        AvailabilityService availabilityService,
                        PricingService pricingService) {
        this.hotelRepository = hotelRepository;
        this.availabilityService = availabilityService;
        this.pricingService = pricingService;
    }

    @Transactional(readOnly = true)
    public List<HotelResponse> search(String city, LocalDate checkIn, LocalDate checkOut) {
        if ((checkIn == null) != (checkOut == null)) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "Provide both check-in and check-out dates");
        }
        boolean withDates = checkIn != null;
        if (withDates) {
            pricingService.validateStay(checkIn, checkOut);
        }
        List<Hotel> hotels = (city == null || city.isBlank())
                ? hotelRepository.findAll()
                : hotelRepository.findByCityContainingIgnoreCase(city.trim());

        return hotels.stream()
                .map(h -> toResponse(h, withDates ? availabilityService.roomsAvailable(h, checkIn, checkOut) : null))
                .toList();
    }

    @Transactional(readOnly = true)
    public HotelResponse getHotel(Long id) {
        return toResponse(findHotel(id), null);
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse checkAvailability(Long id, LocalDate checkIn, LocalDate checkOut) {
        pricingService.validateStay(checkIn, checkOut);
        Hotel hotel = findHotel(id);

        long nights = pricingService.calculateNights(checkIn, checkOut);
        var total = pricingService.calculateTotal(hotel.getPricePerNight(), nights);
        int roomsLeft = availabilityService.roomsAvailable(hotel, checkIn, checkOut);
        boolean available = roomsLeft > 0;

        LocalDate suggestedIn = null;
        LocalDate suggestedOut = null;
        List<HotelResponse> alternatives = List.of();

        if (!available) {
            Optional<LocalDate> nearest = availabilityService.findNearestAvailableCheckIn(hotel, checkIn, checkOut);
            if (nearest.isPresent()) {
                suggestedIn = nearest.get();
                suggestedOut = suggestedIn.plusDays(nights);
            }
            alternatives = hotelRepository.findByCityIgnoreCase(hotel.getCity()).stream()
                    .filter(h -> !h.getId().equals(hotel.getId()))
                    .map(h -> toResponse(h, availabilityService.roomsAvailable(h, checkIn, checkOut)))
                    .filter(r -> r.roomsLeft() > 0)
                    .toList();
        }

        return new AvailabilityResponse(toResponse(hotel, roomsLeft), checkIn, checkOut, nights, total,
                roomsLeft, available, suggestedIn, suggestedOut, alternatives);
    }

    private Hotel findHotel(Long id) {
        return hotelRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Hotel not found"));
    }

    private HotelResponse toResponse(Hotel h, Integer roomsLeft) {
        List<String> amenities = h.getAmenities() == null || h.getAmenities().isBlank()
                ? List.of()
                : Arrays.stream(h.getAmenities().split(",")).map(String::trim).toList();
        return new HotelResponse(h.getId(), h.getName(), h.getCity(), h.getAddress(), h.getDescription(),
                amenities, h.getImageUrl(), h.getPricePerNight(), h.getTotalRooms(), roomsLeft);
    }
}