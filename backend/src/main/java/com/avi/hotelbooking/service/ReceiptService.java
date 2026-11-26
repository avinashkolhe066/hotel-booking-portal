package com.avi.hotelbooking.service;

import com.avi.hotelbooking.dto.BookingResponse;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class ReceiptService {

    private static final Color PRIMARY = new Color(47, 91, 234);
    private static final Color TEXT = new Color(26, 33, 51);
    private static final Color MUTED = new Color(102, 112, 133);
    private static final Color BORDER = new Color(227, 231, 240);
    private static final Color SOFT = new Color(244, 246, 251);
    private static final Color GREEN = new Color(23, 128, 61);
    private static final Color RED = new Color(180, 35, 24);

    private static final Font BRAND = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, PRIMARY);
    private static final Font SUBTITLE = FontFactory.getFont(FontFactory.HELVETICA, 11, MUTED);
    private static final Font LABEL = FontFactory.getFont(FontFactory.HELVETICA, 10, MUTED);
    private static final Font VALUE = FontFactory.getFont(FontFactory.HELVETICA, 11, TEXT);
    private static final Font VALUE_BOLD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, TEXT);
    private static final Font REFERENCE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, TEXT);
    private static final Font TOTAL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 15, TEXT);
    private static final Font SMALL = FontFactory.getFont(FontFactory.HELVETICA, 9, MUTED);

    private static final DateTimeFormatter DATE =
            DateTimeFormatter.ofPattern("EEE, dd MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter DATE_TIME =
            DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm", Locale.ENGLISH);

    public byte[] generate(BookingResponse b) {
        boolean cancelled = "CANCELLED".equals(b.status());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 48, 48, 48, 48);
            PdfWriter.getInstance(doc, out);
            doc.open();

            // Header
            doc.add(new Paragraph("StayEasy", BRAND));
            Paragraph subtitle = new Paragraph("Booking receipt", SUBTITLE);
            subtitle.setSpacingAfter(16);
            doc.add(subtitle);

            // Reference + status
            PdfPTable top = new PdfPTable(new float[]{3f, 1.4f});
            top.setWidthPercentage(100);

            PdfPCell refCell = boxCell(SOFT);
            refCell.addElement(new Paragraph("BOOKING REFERENCE", LABEL));
            refCell.addElement(new Paragraph(b.reference(), REFERENCE));
            top.addCell(refCell);

            PdfPCell statusCell = boxCell(SOFT);
            Paragraph statusLabel = new Paragraph("STATUS", LABEL);
            statusLabel.setAlignment(Element.ALIGN_RIGHT);
            Paragraph statusValue = new Paragraph(b.status(),
                    FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, cancelled ? RED : GREEN));
            statusValue.setAlignment(Element.ALIGN_RIGHT);
            statusCell.addElement(statusLabel);
            statusCell.addElement(statusValue);
            top.addCell(statusCell);
            doc.add(top);

            // Details
            PdfPTable details = new PdfPTable(new float[]{1f, 2f});
            details.setWidthPercentage(100);
            details.setSpacingBefore(18);
            BigDecimal perNight = b.totalAmount().divide(BigDecimal.valueOf(b.nights()), 2, RoundingMode.HALF_UP);

            row(details, "Hotel", b.hotelName());
            row(details, "City", b.city());
            row(details, "Guest name", b.guestName());
            row(details, "Guest email", b.guestEmail());
            row(details, "Check-in", b.checkIn().format(DATE));
            row(details, "Check-out", b.checkOut().format(DATE));
            row(details, "Nights", String.valueOf(b.nights()));
            row(details, "Rate per night", money(perNight));
            row(details, "Booked on", b.createdAt().format(DATE_TIME));
            doc.add(details);

            // Total
            PdfPTable total = new PdfPTable(new float[]{1f, 2f});
            total.setWidthPercentage(100);
            PdfPCell totalLabel = boxCell(SOFT);
            totalLabel.addElement(new Paragraph("TOTAL AMOUNT", VALUE_BOLD));
            PdfPCell totalValue = boxCell(SOFT);
            Paragraph amount = new Paragraph(money(b.totalAmount()), TOTAL);
            amount.setAlignment(Element.ALIGN_RIGHT);
            totalValue.addElement(amount);
            total.addCell(totalLabel);
            total.addCell(totalValue);
            doc.add(total);

            // Payment message
            PdfPTable pay = new PdfPTable(1);
            pay.setWidthPercentage(100);
            pay.setSpacingBefore(22);
            PdfPCell payCell = new PdfPCell();
            payCell.setPadding(14);
            payCell.setBorderWidth(1f);
            if (cancelled) {
                payCell.setBackgroundColor(SOFT);
                payCell.setBorderColor(BORDER);
                payCell.addElement(new Paragraph("BOOKING CANCELLED", VALUE_BOLD));
                payCell.addElement(new Paragraph("This booking has been cancelled. No payment is due.", VALUE));
            } else {
                payCell.setBackgroundColor(new Color(255, 247, 224));
                payCell.setBorderColor(new Color(243, 217, 139));
                payCell.addElement(new Paragraph("PAYMENT AT HOTEL RECEPTION", VALUE_BOLD));
                Paragraph message = new Paragraph("Please pay the total bill of " + money(b.totalAmount())
                        + " at the hotel reception during check-in. No payment has been collected online.", VALUE);
                message.setSpacingBefore(4);
                payCell.addElement(message);
            }
            pay.addCell(payCell);
            doc.add(pay);

            // Footer
            Paragraph note = new Paragraph("Please carry this receipt and a valid photo ID at check-in.", SMALL);
            note.setSpacingBefore(18);
            doc.add(note);
            doc.add(new Paragraph("Computer-generated receipt, created on "
                    + LocalDateTime.now().format(DATE_TIME) + ".", SMALL));

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Could not generate receipt", e);
        }
    }

    private static PdfPCell boxCell(Color background) {
        PdfPCell cell = new PdfPCell();
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setBackgroundColor(background);
        cell.setPadding(14);
        return cell;
    }

    private static void row(PdfPTable table, String label, String value) {
        PdfPCell l = new PdfPCell(new Phrase(label, LABEL));
        PdfPCell v = new PdfPCell(new Phrase(value, VALUE));
        for (PdfPCell c : new PdfPCell[]{l, v}) {
            c.setBorder(Rectangle.BOTTOM);
            c.setBorderColor(BORDER);
            c.setPaddingTop(8);
            c.setPaddingBottom(8);
        }
        table.addCell(l);
        table.addCell(v);
    }

    private static String money(BigDecimal amount) {
        return String.format(Locale.ENGLISH, "INR %,.2f", amount);
    }
}