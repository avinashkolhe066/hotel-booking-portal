package com.avi.hotelbooking;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.avi.hotelbooking.service.AvailabilityService;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AvailabilityServiceTest {

    private static final LocalDate DEC1 = LocalDate.of(2026, 12, 1);
    private static final LocalDate DEC2 = LocalDate.of(2026, 12, 2);
    private static final LocalDate DEC3 = LocalDate.of(2026, 12, 3);
    private static final LocalDate DEC4 = LocalDate.of(2026, 12, 4);

    @Test
    void allRoomsFreeWhenNothingBooked() {
        assertEquals(5, AvailabilityService.minAvailable(5, Map.of(), DEC1, DEC4));
    }

    @Test
    void usesTheTightestNightOfTheStay() {
        Map<LocalDate, Integer> booked = Map.of(DEC1, 1, DEC2, 4, DEC3, 2);
        assertEquals(1, AvailabilityService.minAvailable(5, booked, DEC1, DEC4));
    }

    @Test
    void soldOutNightMakesWholeStayUnavailable() {
        Map<LocalDate, Integer> booked = Map.of(DEC2, 3);
        assertEquals(0, AvailabilityService.minAvailable(3, booked, DEC1, DEC4));
    }

    @Test
    void checkOutDayDoesNotBlockNextCheckIn() {
        // Existing stay Dec 1 -> Dec 3 occupies nights Dec 1 and Dec 2 only.
        Map<LocalDate, Integer> booked = Map.of(DEC1, 1, DEC2, 1);
        assertEquals(1, AvailabilityService.minAvailable(1, booked, DEC1.plusDays(2), DEC4));
    }

    @Test
    void overbookedDataNeverReturnsNegative() {
        Map<LocalDate, Integer> booked = Map.of(DEC1, 9);
        assertEquals(0, AvailabilityService.minAvailable(2, booked, DEC1, DEC2));
    }
}