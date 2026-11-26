import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { BookingSummaryComponent } from '../../components/booking-summary.component';
import { Booking } from '../../models/models';
import { ApiService } from '../../services/api.service';
import { getSavedRefs, removeRef, saveRef } from '../../services/booking-store';
import { errorMessage } from '../../services/utils';

@Component({
  selector: 'app-manage-booking',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, CurrencyPipe, BookingSummaryComponent],
  template: `
    <div class="medium">
      <h1>My bookings</h1>
      <p class="muted">Bookings made on this device. Each one can be viewed, downloaded as a receipt, or cancelled.</p>

      @if (error) {
        <div class="alert alert-error">{{ error }}</div>
      }
      @if (info) {
        <div class="alert alert-ok">{{ info }}</div>
      }

      @if (loadingList) {
        <p class="muted">Loading your bookings…</p>
      } @else if (bookings.length === 0) {
        <div class="card empty">
          <div class="empty-icon">🧳</div>
          <strong>No bookings on this device yet</strong>
          <p class="muted">Book a hotel, or find an older booking below using its reference and email.</p>
          <a class="btn btn-small" routerLink="/">Browse hotels</a>
        </div>
      } @else {
        <div class="booking-list">
          @for (b of bookings; track b.reference) {
            <div class="card booking-item">
              <div class="row-between">
                <div>
                  <strong>{{ b.hotelName }}</strong> <span class="muted">· {{ b.city }}</span>
                  <div class="muted small">
                    {{ b.checkIn | date: 'dd MMM' }} → {{ b.checkOut | date: 'dd MMM yyyy' }} ·
                    {{ b.nights }} night{{ b.nights === 1 ? '' : 's' }} ·
                    {{ b.totalAmount | currency: 'INR' : 'symbol' : '1.0-0' }}
                  </div>
                  <div class="small">Ref: <strong>{{ b.reference }}</strong></div>
                </div>
                <span class="badge" [class.badge-ok]="b.status === 'CONFIRMED'" [class.badge-danger]="b.status === 'CANCELLED'">
                  {{ b.status }}
                </span>
              </div>

              <div class="actions">
                <button class="btn btn-small btn-ghost" type="button" (click)="toggle(b.reference)">
                  {{ expanded === b.reference ? 'Hide details' : 'View details' }}
                </button>
                <a class="btn btn-small btn-ghost" [href]="receiptUrl(b)">📄 Receipt (PDF)</a>
                @if (b.status === 'CONFIRMED') {
                  <a class="btn btn-small btn-ghost" [href]="calendarUrl(b)">📅 Calendar</a>
                  <button class="btn btn-small btn-danger" type="button" (click)="cancel(b)" [disabled]="cancelling === b.reference">
                    {{ cancelling === b.reference ? 'Cancelling…' : 'Cancel' }}
                  </button>
                }
              </div>

              @if (expanded === b.reference) {
                <app-booking-summary [booking]="b" />
              }
            </div>
          }
        </div>
      }

      <section class="card pad">
        <h2>Find another booking</h2>
        <p class="muted">Made a booking on another device? Enter its reference and email to add it here.</p>
        <form (ngSubmit)="lookup()">
          <label>Booking reference
            <input name="reference" [(ngModel)]="reference" placeholder="HB-XXXXXXXX" required />
          </label>
          <label>Email
            <input type="email" name="email" [(ngModel)]="email" placeholder="you@example.com" required />
          </label>
          <button class="btn btn-block" type="submit" [disabled]="loading">{{ loading ? 'Searching…' : 'Find booking' }}</button>
        </form>
      </section>
    </div>
  `,
})
export class ManageBookingComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  bookings: Booking[] = [];
  loadingList = true;
  expanded: string | null = null;

  reference = '';
  email = '';
  loading = false;
  cancelling: string | null = null;
  error = '';
  info = '';

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.reference = q.get('ref') ?? '';
    this.email = q.get('email') ?? '';
    this.loadMyBookings(() => {
      if (this.reference && this.email) {
        this.lookup();
      }
    });
  }

  private loadMyBookings(done?: () => void): void {
    const saved = getSavedRefs();
    if (saved.length === 0) {
      this.loadingList = false;
      done?.();
      return;
    }
    forkJoin(
      saved.map((s) =>
        this.api.getBooking(s.reference, s.email).pipe(
          catchError((e) => {
            // Forget bookings that no longer exist; keep them on network errors.
            if (e instanceof HttpErrorResponse && e.status === 404) {
              removeRef(s.reference);
            }
            return of(null);
          })
        )
      )
    ).subscribe((results) => {
      this.bookings = this.sortNewest(results.filter((b): b is Booking => b !== null));
      this.loadingList = false;
      done?.();
    });
  }

  private sortNewest(list: Booking[]): Booking[] {
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private upsert(b: Booking): void {
    const others = this.bookings.filter((x) => x.reference !== b.reference);
    this.bookings = this.sortNewest([b, ...others]);
  }

  toggle(reference: string): void {
    this.expanded = this.expanded === reference ? null : reference;
  }

  receiptUrl(b: Booking): string {
    return this.api.receiptUrl(b.reference, b.guestEmail);
  }

  calendarUrl(b: Booking): string {
    return this.api.calendarUrl(b.reference, b.guestEmail);
  }

  lookup(): void {
    this.error = '';
    this.info = '';
    if (!this.reference.trim() || !this.email.trim()) {
      this.error = 'Please enter both the booking reference and email.';
      return;
    }
    this.loading = true;
    this.api.getBooking(this.reference.trim(), this.email.trim()).subscribe({
      next: (b) => {
        saveRef({ reference: b.reference, email: b.guestEmail });
        this.upsert(b);
        this.expanded = b.reference;
        this.info = 'Booking found and added to your list.';
        this.reference = '';
        this.email = '';
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.loading = false;
      },
    });
  }

  cancel(b: Booking): void {
    if (!confirm('Cancel booking ' + b.reference + '? This cannot be undone.')) return;
    this.error = '';
    this.info = '';
    this.cancelling = b.reference;
    this.api.cancelBooking(b.reference, b.guestEmail).subscribe({
      next: (updated) => {
        this.upsert(updated);
        this.info = 'Booking ' + updated.reference + ' was cancelled and the room has been released.';
        this.cancelling = null;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.cancelling = null;
      },
    });
  }
}