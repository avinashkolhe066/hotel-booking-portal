import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Booking } from '../models/models';

@Component({
  selector: 'app-booking-summary',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="card summary">
      <div class="summary-head">
        <div>
          <div class="muted small">Booking reference</div>
          <div class="reference">{{ booking.reference }}</div>
        </div>
        <span class="badge" [class.badge-ok]="booking.status === 'CONFIRMED'" [class.badge-danger]="booking.status === 'CANCELLED'">
          {{ booking.status }}
        </span>
      </div>
      <dl class="details">
        <dt>Hotel</dt><dd>{{ booking.hotelName }}, {{ booking.city }}</dd>
        <dt>Guest</dt><dd>{{ booking.guestName }} ({{ booking.guestEmail }})</dd>
        <dt>Check-in</dt><dd>{{ booking.checkIn | date: 'EEE, dd MMM yyyy' }}</dd>
        <dt>Check-out</dt><dd>{{ booking.checkOut | date: 'EEE, dd MMM yyyy' }}</dd>
        <dt>Nights</dt><dd>{{ booking.nights }}</dd>
        <dt>Total</dt><dd><strong>{{ booking.totalAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</strong></dd>
      </dl>

      @if (booking.status === 'CONFIRMED') {
        <div class="pay-note">
          <span class="pay-icon">💳</span>
          <div>
            <strong>Pay at the hotel reception</strong>
            <div>
              Please pay the total bill of {{ booking.totalAmount | currency: 'INR' : 'symbol' : '1.0-0' }}
              at the hotel reception during check-in. No online payment is needed.
            </div>
          </div>
        </div>
      } @else {
        <div class="alert alert-error">This booking is cancelled. No payment is due.</div>
      }
    </div>
  `,
})
export class BookingSummaryComponent {
  @Input({ required: true }) booking!: Booking;
}