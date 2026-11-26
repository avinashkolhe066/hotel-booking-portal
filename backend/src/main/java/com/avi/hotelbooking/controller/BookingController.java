package com.avi.hotelbooking.controller;

import com.avi.hotelbooking.dto.BookingRequest;
import com.avi.hotelbooking.dto.BookingResponse;
import com.avi.hotelbooking.service.BookingService;
import com.avi.hotelbooking.service.CalendarService;
import com.avi.hotelbooking.service.ReceiptService;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final CalendarService calendarService;
    private final ReceiptService receiptService;

    public BookingController(BookingService bookingService,
                             CalendarService calendarService,
                             ReceiptService receiptService) {
        this.bookingService = bookingService;
        this.calendarService = calendarService;
        this.receiptService = receiptService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse create(@Valid @RequestBody BookingRequest request) {
        return bookingService.create(request);
    }

    @GetMapping("/{reference}")
    public BookingResponse get(@PathVariable String reference, @RequestParam String email) {
        return bookingService.lookup(reference, email);
    }

    @PostMapping("/{reference}/cancel")
    public BookingResponse cancel(@PathVariable String reference, @RequestParam String email) {
        return bookingService.cancel(reference, email);
    }

    @GetMapping("/{reference}/calendar")
    public ResponseEntity<byte[]> calendar(@PathVariable String reference, @RequestParam String email) {
        BookingResponse booking = bookingService.lookup(reference, email);
        byte[] body = calendarService.generateIcs(booking).getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "text/calendar; charset=utf-8")
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + booking.reference() + ".ics\"")
                .body(body);
    }

    @GetMapping("/{reference}/receipt")
    public ResponseEntity<byte[]> receipt(@PathVariable String reference, @RequestParam String email) {
        BookingResponse booking = bookingService.lookup(reference, email);
        byte[] pdf = receiptService.generate(booking);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"Receipt-" + booking.reference() + ".pdf\"")
                .body(pdf);
    }
}