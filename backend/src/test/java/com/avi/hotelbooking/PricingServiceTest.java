package com.avi.hotelbooking;

import static org.junit.jupiter.api.Assertions.*;

import com.avi.hotelbooking.exception.BookingException;
import com.avi.hotelbooking.service.PricingService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class PricingServiceTest {

    private final Clock fixed = Clock.fixed(Instant.parse("2026-11-25T10:00:00Z"), ZoneOffset.UTC);
    private final PricingService pricing = new PricingService(fixed);

    @Test
    void calculatesNightsBetweenDates() {
        assertEquals(3, pricing.calculateNights(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 4)));
    }

    @Test
    void totalIsNightsTimesPrice() {
        assertEquals(new BigDecimal("15600.00"), pricing.calculateTotal(new BigDecimal("5200.00"), 3));
    }

    @Test
    void acceptsCheckInToday() {
        assertDoesNotThrow(() -> pricing.validateStay(LocalDate.of(2026, 11, 25), LocalDate.of(2026, 11, 26)));
    }

    @Test
    void rejectsPastCheckIn() {
        BookingException ex = assertThrows(BookingException.class,
                () -> pricing.validateStay(LocalDate.of(2026, 11, 24), LocalDate.of(2026, 11, 26)));
        assertEquals("Check-in date cannot be in the past", ex.getMessage());
    }

    @Test
    void rejectsCheckOutNotAfterCheckIn() {
        assertThrows(BookingException.class,
                () -> pricing.validateStay(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 1)));
        assertThrows(BookingException.class,
                () -> pricing.validateStay(LocalDate.of(2026, 12, 5), LocalDate.of(2026, 12, 1)));
    }

    @Test
    void rejectsStaysLongerThanLimit() {
        assertThrows(BookingException.class,
                () -> pricing.validateStay(LocalDate.of(2026, 12, 1), LocalDate.of(2027, 1, 15)));
    }
}