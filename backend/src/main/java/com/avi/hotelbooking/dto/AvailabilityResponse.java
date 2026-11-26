package com.avi.hotelbooking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AvailabilityResponse(
        HotelResponse hotel,
        LocalDate checkIn,
        LocalDate checkOut,
        long nights,
        BigDecimal totalAmount,
        int roomsLeft,
        boolean available,
        LocalDate suggestedCheckIn,        // surprise feature: nearest open dates
        LocalDate suggestedCheckOut,
        List<HotelResponse> alternativeHotels) {
}