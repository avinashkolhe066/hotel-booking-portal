package com.avi.hotelbooking;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.avi.hotelbooking.dto.BookingResponse;
import com.avi.hotelbooking.service.ReceiptService;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class ReceiptServiceTest {

    private final ReceiptService service = new ReceiptService();

    private BookingResponse sample(String status) {
        return new BookingResponse("HB-TEST1234", 1L, "Marine Drive Grand", "Mumbai", "Avi", "avi@example.com",
                LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 13), 3,
                new BigDecimal("22500.00"), status, LocalDateTime.of(2026, 11, 26, 10, 0));
    }

    @Test
    void generatesPdfForConfirmedBooking() {
        byte[] pdf = service.generate(sample("CONFIRMED"));
        assertTrue(pdf.length > 500);
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
    }

    @Test
    void generatesPdfForCancelledBooking() {
        byte[] pdf = service.generate(sample("CANCELLED"));
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
    }
}