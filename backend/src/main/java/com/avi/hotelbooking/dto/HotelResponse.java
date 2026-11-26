package com.avi.hotelbooking.dto;

import java.math.BigDecimal;
import java.util.List;

public record HotelResponse(
        Long id,
        String name,
        String city,
        String address,
        String description,
        List<String> amenities,
        String imageUrl,
        BigDecimal pricePerNight,
        int totalRooms,
        Integer roomsLeft) {   // null when no dates were selected
}