package com.avi.hotelbooking.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "room_inventory")
public class RoomInventory {
    @EmbeddedId
    private RoomInventoryId id;

    @Column(name = "booked_rooms")
    private int bookedRooms;

    protected RoomInventory() {}

    public RoomInventory(RoomInventoryId id, int bookedRooms) {
        this.id = id;
        this.bookedRooms = bookedRooms;
    }

    public RoomInventoryId getId() { return id; }
    public int getBookedRooms() { return bookedRooms; }
    public void setBookedRooms(int bookedRooms) { this.bookedRooms = bookedRooms; }
}