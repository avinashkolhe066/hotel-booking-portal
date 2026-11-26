package com.avi.hotelbooking.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "hotels")
public class Hotel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String city;
    private String address;
    private String description;
    private String amenities;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "price_per_night")
    private BigDecimal pricePerNight;

    @Column(name = "total_rooms")
    private int totalRooms;

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getCity() { return city; }
    public String getAddress() { return address; }
    public String getDescription() { return description; }
    public String getAmenities() { return amenities; }
    public String getImageUrl() { return imageUrl; }
    public BigDecimal getPricePerNight() { return pricePerNight; }
    public int getTotalRooms() { return totalRooms; }
}