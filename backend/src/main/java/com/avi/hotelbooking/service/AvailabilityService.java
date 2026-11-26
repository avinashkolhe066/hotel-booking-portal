package com.avi.hotelbooking.service;

import com.avi.hotelbooking.entity.Hotel;
import com.avi.hotelbooking.entity.RoomInventory;
import com.avi.hotelbooking.entity.RoomInventoryId;
import com.avi.hotelbooking.exception.BookingException;
import com.avi.hotelbooking.repository.RoomInventoryRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A stay occupies the nights [checkIn, checkOut). The check-out day is NOT occupied,
 * so one guest can check out the same day another checks in.
 */
@Service
public class AvailabilityService {

    private static final int SEARCH_WINDOW_DAYS = 14;

    private final RoomInventoryRepository inventoryRepository;
    private final Clock clock;

    public AvailabilityService(RoomInventoryRepository inventoryRepository, Clock clock) {
        this.inventoryRepository = inventoryRepository;
        this.clock = clock;
    }

    /** Rooms free on the tightest night of the stay. Pure function, easy to unit test. */
    public static int minAvailable(int totalRooms, Map<LocalDate, Integer> booked,
                                   LocalDate checkIn, LocalDate checkOut) {
        int min = totalRooms;
        for (LocalDate d = checkIn; d.isBefore(checkOut); d = d.plusDays(1)) {
            min = Math.min(min, totalRooms - booked.getOrDefault(d, 0));
        }
        return Math.max(min, 0);
    }

    @Transactional(readOnly = true)
    public Map<LocalDate, Integer> loadBooked(Long hotelId, LocalDate from, LocalDate to) {
        Map<LocalDate, Integer> map = new HashMap<>();
        for (RoomInventory r : inventoryRepository.findRange(hotelId, from, to)) {
            map.put(r.getId().getStayDate(), r.getBookedRooms());
        }
        return map;
    }

    @Transactional(readOnly = true)
    public int roomsAvailable(Hotel hotel, LocalDate checkIn, LocalDate checkOut) {
        return minAvailable(hotel.getTotalRooms(),
                loadBooked(hotel.getId(), checkIn, checkOut), checkIn, checkOut);
    }

    /** Caller must already hold the hotel row lock (see BookingService). */
    @Transactional
    public void reserve(Hotel hotel, LocalDate checkIn, LocalDate checkOut) {
        List<RoomInventory> rows = new ArrayList<>();
        for (LocalDate d = checkIn; d.isBefore(checkOut); d = d.plusDays(1)) {
            RoomInventoryId id = new RoomInventoryId(hotel.getId(), d);
            RoomInventory row = inventoryRepository.findById(id)
                    .orElseGet(() -> new RoomInventory(id, 0));
            if (row.getBookedRooms() >= hotel.getTotalRooms()) {
                throw new BookingException(HttpStatus.CONFLICT,
                        "Sorry, no rooms are left for " + d + ". Please try different dates.");
            }
            rows.add(row);
        }
        rows.forEach(r -> r.setBookedRooms(r.getBookedRooms() + 1));
        inventoryRepository.saveAll(rows);
    }

    /** Caller must already hold the hotel row lock. */
    @Transactional
    public void release(Long hotelId, LocalDate checkIn, LocalDate checkOut) {
        List<RoomInventory> rows = new ArrayList<>();
        for (LocalDate d = checkIn; d.isBefore(checkOut); d = d.plusDays(1)) {
            inventoryRepository.findById(new RoomInventoryId(hotelId, d)).ifPresent(r -> {
                r.setBookedRooms(Math.max(0, r.getBookedRooms() - 1));
                rows.add(r);
            });
        }
        inventoryRepository.saveAll(rows);
    }

    /** Surprise feature: closest shifted check-in (same length of stay) with a free room. */
    @Transactional(readOnly = true)
    public Optional<LocalDate> findNearestAvailableCheckIn(Hotel hotel, LocalDate checkIn, LocalDate checkOut) {
        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        Map<LocalDate, Integer> booked = loadBooked(hotel.getId(),
                checkIn.minusDays(SEARCH_WINDOW_DAYS), checkOut.plusDays(SEARCH_WINDOW_DAYS));
        LocalDate today = LocalDate.now(clock);

        for (int i = 1; i <= SEARCH_WINDOW_DAYS; i++) {
            for (int shift : new int[]{i, -i}) {
                LocalDate start = checkIn.plusDays(shift);
                if (start.isBefore(today)) continue;
                LocalDate end = start.plusDays(nights);
                if (minAvailable(hotel.getTotalRooms(), booked, start, end) > 0) {
                    return Optional.of(start);
                }
            }
        }
        return Optional.empty();
    }
}