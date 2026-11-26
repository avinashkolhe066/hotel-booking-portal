package com.avi.hotelbooking.service;

import com.avi.hotelbooking.exception.BookingException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class PricingService {

    public static final int MAX_NIGHTS = 30;

    private final Clock clock;

    public PricingService(Clock clock) {
        this.clock = clock;
    }

    public void validateStay(LocalDate checkIn, LocalDate checkOut) {
        if (checkIn == null || checkOut == null) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "Check-in and check-out dates are required");
        }
        if (checkIn.isBefore(LocalDate.now(clock))) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "Check-in date cannot be in the past");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw new BookingException(HttpStatus.BAD_REQUEST, "Check-out must be after check-in");
        }
        if (calculateNights(checkIn, checkOut) > MAX_NIGHTS) {
            throw new BookingException(HttpStatus.BAD_REQUEST,
                    "Maximum stay is " + MAX_NIGHTS + " nights");
        }
    }

    public long calculateNights(LocalDate checkIn, LocalDate checkOut) {
        return ChronoUnit.DAYS.between(checkIn, checkOut);
    }

    public BigDecimal calculateTotal(BigDecimal pricePerNight, long nights) {
        return pricePerNight.multiply(BigDecimal.valueOf(nights)).setScale(2, RoundingMode.HALF_UP);
    }
}