package com.avi.hotelbooking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BookingResponse(
        String reference,
        Long hotelId,
        String hotelName,
        String city,
        String guestName,
        String guestEmail,
        LocalDate checkIn,
        LocalDate checkOut,
        int nights,
        BigDecimal totalAmount,
        String status,
        LocalDateTime createdAt) {
}