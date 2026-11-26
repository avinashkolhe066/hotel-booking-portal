package com.avi.hotelbooking.service;

import com.avi.hotelbooking.dto.BookingResponse;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import org.springframework.stereotype.Service;

@Service
public class CalendarService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");

    public String generateIcs(BookingResponse b) {
        String stamp = LocalDateTime.now(ZoneOffset.UTC).format(STAMP);
        return String.join("\r\n",
                "BEGIN:VCALENDAR",
                "VERSION:2.0",
                "PRODID:-//HotelBookingPortal//EN",
                "BEGIN:VEVENT",
                "UID:" + b.reference() + "@hotelbooking",
                "DTSTAMP:" + stamp,
                "DTSTART;VALUE=DATE:" + b.checkIn().format(DATE),
                "DTEND;VALUE=DATE:" + b.checkOut().format(DATE),
                "SUMMARY:Stay at " + b.hotelName() + " (" + b.reference() + ")",
                "LOCATION:" + b.hotelName() + ", " + b.city(),
                "DESCRIPTION:Booking reference " + b.reference() + ". Total: INR " + b.totalAmount(),
                "END:VEVENT",
                "END:VCALENDAR",
                "");
    }
}