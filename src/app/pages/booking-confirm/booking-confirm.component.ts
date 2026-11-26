import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BookingSummaryComponent } from '../../components/booking-summary.component';
import { Booking } from '../../models/models';
import { ApiService } from '../../services/api.service';
import { saveRef } from '../../services/booking-store';
import { errorMessage } from '../../services/utils';

@Component({
  selector: 'app-booking-confirm',
  standalone: true,
  imports: [RouterLink, BookingSummaryComponent],
  template: `
    <div class="medium">
      @if (loading) {
        <p class="muted">Loading your booking…</p>
      }
      @if (error) {
        <div class="alert alert-error">{{ error }}</div>
        <a class="btn" routerLink="/manage">Find my booking</a>
      }
      @if (booking) {
        <div class="success">
          <div class="tick">✓</div>
          <h1>Booking confirmed!</h1>
          <p class="muted">Here is your receipt. Keep the reference and email: you need both to view or cancel this booking.</p>
        </div>

        <app-booking-summary [booking]="booking" />

        <div class="actions">
          <a class="btn" [href]="receiptUrl">📄 Download receipt (PDF)</a>
          <a class="btn btn-ghost" [href]="calendarUrl">📅 Add to calendar</a>
          <a class="btn btn-ghost" routerLink="/manage">My bookings</a>
          <a class="btn btn-ghost" routerLink="/">Book another hotel</a>
        </div>
      }
    </div>
  `,
})
export class BookingConfirmComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  booking: Booking | null = null;
  loading = true;
  error = '';
  calendarUrl = '';
  receiptUrl = '';

  ngOnInit(): void {
    const reference = this.route.snapshot.paramMap.get('reference') ?? '';
    const email = this.route.snapshot.queryParamMap.get('email') ?? '';
    if (!email) {
      this.loading = false;
      this.error = 'Email is required to show this booking.';
      return;
    }
    this.calendarUrl = this.api.calendarUrl(reference, email);
    this.receiptUrl = this.api.receiptUrl(reference, email);
    this.api.getBooking(reference, email).subscribe({
      next: (b) => {
        this.booking = b;
        saveRef({ reference: b.reference, email: b.guestEmail });
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }
}