import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { combineLatest } from 'rxjs';
import { Availability, Hotel } from '../../models/models';
import { ApiService } from '../../services/api.service';
import { amenityIcon, errorMessage, fieldErrorsOf, nextDayIso, nightsBetween, todayIso } from '../../services/utils';

@Component({
  selector: 'app-hotel-details',
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  template: `
    <a routerLink="/" class="back">← Back to hotels</a>

    @if (hotelError) {
      <div class="alert alert-error">{{ hotelError }}</div>
    }

    @if (!hotel && !hotelError) {
      <div class="layout">
        <div class="card"><div class="sk sk-hero"></div></div>
        <div class="card pad"><div class="sk sk-line"></div><div class="sk sk-line w60"></div></div>
      </div>
    }

    @if (hotel) {
      <div class="layout">
        <!-- LEFT: hotel info -->
        <section class="card detail-card">
          <img class="detail-img" [src]="hotel.imageUrl" [alt]="hotel.name" (error)="onImgError($event)" />
          <div class="detail-body">
            <h1>{{ hotel.name }}</h1>
            <div class="muted">📍 {{ hotel.address }}, {{ hotel.city }}</div>
            <p class="lead">{{ hotel.description }}</p>

            <h3>Amenities</h3>
            <div class="amenity-grid">
              @for (a of hotel.amenities; track a) {
                <div class="amenity"><span>{{ icon(a) }}</span> {{ a }}</div>
              }
            </div>

            <h3>Room</h3>
            <div class="room-row">
              <div>
                <strong>Standard room</strong>
                <div class="muted small">{{ hotel.totalRooms }} rooms in this hotel · Free cancellation before check-in</div>
              </div>
              <div class="right">
                <strong class="price">{{ hotel.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                <div class="muted small">per night</div>
              </div>
            </div>
          </div>
        </section>

        <!-- RIGHT: booking panel -->
        <aside>
          <section id="booking-panel" class="card pad booking-panel">
            <form (ngSubmit)="checkDates()">
              <label>Check-in
                <input type="date" name="checkIn" [(ngModel)]="checkIn" [min]="today" (ngModelChange)="onCheckInChange()" />
              </label>
              <label>Check-out
                <input type="date" name="checkOut" [(ngModel)]="checkOut" [min]="checkIn || today" />
              </label>
              @if (nightsPreview > 0) {
                <div class="nights-hint">{{ nightsPreview }} night{{ nightsPreview === 1 ? '' : 's' }}</div>
              }
              <button class="btn btn-block" type="submit">Check availability</button>
            </form>

            @if (dateError) {
              <div class="alert alert-error">{{ dateError }}</div>
            }
            @if (loadingAvailability) {
              <p class="muted">Checking availability…</p>
            }

            @if (availability; as a) {
              <hr />
              @if (a.available) {
                <div class="row-between">
                  <strong>Your stay</strong>
                  @if (a.roomsLeft <= 2) {
                    <span class="badge badge-warn">Only {{ a.roomsLeft }} left!</span>
                  } @else {
                    <span class="badge badge-ok">{{ a.roomsLeft }} rooms available</span>
                  }
                </div>
                <div class="muted small stay-dates">
                  {{ a.checkIn | date: 'EEE, dd MMM' }} → {{ a.checkOut | date: 'EEE, dd MMM yyyy' }}
                </div>

                <div class="breakdown">
                  <div class="row-between">
                    <span>{{ hotel.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }} × {{ a.nights }} night{{ a.nights === 1 ? '' : 's' }}</span>
                    <span>{{ a.totalAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</span>
                  </div>
                  <div class="row-between total-row">
                    <strong>Total</strong>
                    <strong class="total">{{ a.totalAmount | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                  </div>
                </div>

                <form #f="ngForm" (ngSubmit)="book(f.valid === true)" novalidate>
                  <label>Full name
                    <input name="guestName" [(ngModel)]="guestName" required maxlength="100" #nameCtl="ngModel" />
                  </label>
                  @if (fieldErrors['guestName'] || (nameCtl.invalid && f.submitted)) {
                    <div class="field-error">{{ fieldErrors['guestName'] || 'Name is required' }}</div>
                  }
                  <label>Email
                    <input type="email" name="guestEmail" [(ngModel)]="guestEmail" required email maxlength="150" #emailCtl="ngModel" />
                  </label>
                  @if (fieldErrors['guestEmail'] || (emailCtl.invalid && f.submitted)) {
                    <div class="field-error">{{ fieldErrors['guestEmail'] || 'Enter a valid email address' }}</div>
                  }
                  @if (bookingError) {
                    <div class="alert alert-error">{{ bookingError }}</div>
                  }
                  <button class="btn btn-block" type="submit" [disabled]="submitting">
                    {{ submitting ? 'Booking…' : 'Confirm booking' }}
                  </button>
                  <p class="muted small center">No payment now. You pay the bill at the hotel reception during check-in.</p>
                </form>
              } @else {
                <div class="alert alert-error">
                  <strong>Sold out</strong> for {{ a.checkIn | date: 'dd MMM' }} – {{ a.checkOut | date: 'dd MMM yyyy' }}.
                </div>

                @if (a.suggestedCheckIn && a.suggestedCheckOut) {
                  <div class="suggest">
                    <strong>💡 Nearest available dates</strong>
                    <p>
                      {{ a.suggestedCheckIn | date: 'EEE, dd MMM' }} → {{ a.suggestedCheckOut | date: 'EEE, dd MMM yyyy' }}
                      <span class="muted">({{ a.nights }} night{{ a.nights === 1 ? '' : 's' }})</span>
                    </p>
                    <button class="btn btn-small" type="button" (click)="useSuggestion(a.suggestedCheckIn, a.suggestedCheckOut)">
                      Use these dates
                    </button>
                  </div>
                } @else {
                  <p class="muted small">No free dates found within two weeks of your search.</p>
                }

                @if (a.alternativeHotels.length > 0) {
                  <strong>Available in {{ hotel.city }}</strong>
                  <div class="alt-list">
                    @for (h of a.alternativeHotels; track h.id) {
                      <a class="alt" [routerLink]="['/hotels', h.id]" [queryParams]="stayParams">
                        <span><strong>{{ h.name }}</strong><br /><span class="muted small">{{ h.roomsLeft }} left</span></span>
                        <span>{{ h.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }} →</span>
                      </a>
                    }
                  </div>
                }
              }
            }
          </section>
        </aside>
      </div>

      <div class="mobile-cta">
        <div>
          <strong class="price">{{ hotel.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
          <span class="muted small"> / night</span>
        </div>
        <button class="btn" type="button" (click)="scrollToBooking()">
          {{ availability?.available ? 'Book now' : 'Check dates' }}
        </button>
      </div>
      <div class="mobile-cta-spacer"></div>
    }
  `,
})
export class HotelDetailsComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  today = todayIso();
  hotelId = 0;
  hotel: Hotel | null = null;
  hotelError = '';

  checkIn = '';
  checkOut = '';
  dateError = '';
  stayParams: Params = {};

  availability: Availability | null = null;
  loadingAvailability = false;

  guestName = '';
  guestEmail = '';
  submitting = false;
  bookingError = '';
  fieldErrors: Record<string, string> = {};

  icon = amenityIcon;

  get nightsPreview(): number {
    return nightsBetween(this.checkIn, this.checkOut);
  }

  scrollToBooking(): void {
    document.getElementById('booking-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  ngOnInit(): void {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
      const id = Number(params.get('id'));
      this.checkIn = query.get('checkIn') ?? '';
      this.checkOut = query.get('checkOut') ?? '';
      this.stayParams = this.checkIn && this.checkOut ? { checkIn: this.checkIn, checkOut: this.checkOut } : {};

      if (id !== this.hotelId) {
        this.hotelId = id;
        this.hotel = null;
        this.loadHotel();
      }
      if (this.checkIn && this.checkOut) {
        this.loadAvailability();
      } else {
        this.availability = null;
      }
    });
  }

  private loadHotel(): void {
    this.hotelError = '';
    this.api.getHotel(this.hotelId).subscribe({
      next: (h) => (this.hotel = h),
      error: (e) => (this.hotelError = errorMessage(e)),
    });
  }

  onCheckInChange(): void {
    if (this.checkIn && (!this.checkOut || this.checkOut <= this.checkIn)) {
      this.checkOut = nextDayIso(this.checkIn);
    }
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#dfe4ef"/><text x="50%" y="50%" font-size="48" text-anchor="middle" dominant-baseline="middle">🏨</text></svg>'
      );
  }

  checkDates(): void {
    this.dateError = '';
    if (!this.checkIn || !this.checkOut) {
      this.dateError = 'Please select both check-in and check-out dates.';
      return;
    }
    if (this.checkIn < this.today) {
      this.dateError = 'Check-in date cannot be in the past.';
      return;
    }
    if (this.checkOut <= this.checkIn) {
      this.dateError = 'Check-out must be after check-in.';
      return;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { checkIn: this.checkIn, checkOut: this.checkOut },
      replaceUrl: true,
    });
    // Same dates as before emit no route change, so refresh explicitly.
    this.loadAvailability();
  }

  useSuggestion(checkIn: string, checkOut: string): void {
    this.checkIn = checkIn;
    this.checkOut = checkOut;
    this.checkDates();
  }

  loadAvailability(): void {
    this.dateError = '';
    this.bookingError = '';
    this.loadingAvailability = true;
    this.api.getAvailability(this.hotelId, this.checkIn, this.checkOut).subscribe({
      next: (a) => {
        this.availability = a;
        this.loadingAvailability = false;
      },
      error: (e) => {
        this.availability = null;
        this.dateError = errorMessage(e);
        this.loadingAvailability = false;
      },
    });
  }

  book(formValid: boolean): void {
    this.bookingError = '';
    this.fieldErrors = {};
    if (!formValid || this.submitting) return;

    this.submitting = true;
    this.api
      .createBooking({
        hotelId: this.hotelId,
        guestName: this.guestName,
        guestEmail: this.guestEmail,
        checkIn: this.checkIn,
        checkOut: this.checkOut,
      })
      .subscribe({
        next: (b) => {
          this.submitting = false;
          this.router.navigate(['/confirmation', b.reference], { queryParams: { email: b.guestEmail } });
        },
        error: (e) => {
          this.submitting = false;
          this.fieldErrors = fieldErrorsOf(e);
          const message = errorMessage(e);
          this.loadAvailability(); // someone may have taken the last room
          this.bookingError = message;
        },
      });
  }
}