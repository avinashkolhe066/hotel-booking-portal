import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Params, RouterLink } from '@angular/router';
import { Hotel } from '../../models/models';
import { ApiService } from '../../services/api.service';
import { amenityIcon, errorMessage, nextDayIso, nightsBetween, todayIso } from '../../services/utils';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, CurrencyPipe],
  template: `
    <section class="hero">
      <div class="hero-inner">
        <h1>Find your perfect stay</h1>
        <p>Search by city and dates to see live room availability.</p>

        <form class="search" (ngSubmit)="search()">
          <label>City
            <input name="city" [(ngModel)]="city" placeholder="e.g. Mumbai, Goa, Jaipur" autocomplete="off" />
          </label>
          <label>Check-in
            <input type="date" name="checkIn" [(ngModel)]="checkIn" [min]="today" (ngModelChange)="onCheckInChange()" />
          </label>
          <label>Check-out
            <input type="date" name="checkOut" [(ngModel)]="checkOut" [min]="checkIn || today" />
          </label>
          <button class="btn" type="submit" [disabled]="loading">Search</button>
        </form>

        <div class="quick">
          <span>Popular:</span>
          @for (c of popularCities; track c) {
            <button type="button" class="quick-chip" [class.active]="city.toLowerCase() === c.toLowerCase()" (click)="pickCity(c)">
              {{ c }}
            </button>
          }
          @if (city) {
            <button type="button" class="quick-chip clear" (click)="pickCity('')">✕ Clear</button>
          }
        </div>
      </div>
    </section>

    @if (error) {
      <div class="alert alert-error">{{ error }}</div>
    }

    @if (!loading && !error) {
      <div class="results-bar">
        <div>
          <strong>{{ hotels.length }}</strong> hotel{{ hotels.length === 1 ? '' : 's' }}
          @if (city) { in <strong>{{ city }}</strong> }
          @if (checkIn && checkOut) {
            <span class="muted"> · {{ nights }} night{{ nights === 1 ? '' : 's' }}</span>
          }
        </div>
        <label class="sort">Sort by
          <select [(ngModel)]="sort">
            <option value="recommended">Recommended</option>
            <option value="priceAsc">Price: low to high</option>
            <option value="priceDesc">Price: high to low</option>
            <option value="name">Name</option>
          </select>
        </label>
      </div>
    }

    @if (loading) {
      <div class="grid">
        @for (i of skeletons; track i) {
          <div class="card hotel-card skeleton-card">
            <div class="sk sk-img"></div>
            <div class="hotel-body">
              <div class="sk sk-line w60"></div>
              <div class="sk sk-line w40"></div>
              <div class="sk sk-line"></div>
              <div class="sk sk-line w80"></div>
            </div>
          </div>
        }
      </div>
    } @else if (!error && hotels.length === 0) {
      <div class="card empty">
        <div class="empty-icon">🔍</div>
        <strong>No hotels found{{ city ? ' for "' + city + '"' : '' }}</strong>
        <p class="muted">Try another city, or clear the search to see all hotels.</p>
        <button class="btn btn-small" type="button" (click)="pickCity('')">Show all hotels</button>
      </div>
    }

    @if (!loading) {
      <div class="grid">
        @for (h of sorted; track h.id) {
          <article class="card hotel-card" [class.soldout]="h.roomsLeft === 0">
            <a class="img-wrap" [routerLink]="['/hotels', h.id]" [queryParams]="stayParams">
              <img [src]="h.imageUrl" [alt]="h.name" loading="lazy" (error)="onImgError($event)" />
              @if (h.roomsLeft !== null) {
                @if (h.roomsLeft === 0) {
                  <span class="badge badge-danger img-badge">Sold out</span>
                } @else if (h.roomsLeft <= 2) {
                  <span class="badge badge-warn img-badge">Only {{ h.roomsLeft }} left</span>
                } @else {
                  <span class="badge badge-ok img-badge">Available</span>
                }
              }
            </a>
            <div class="hotel-body">
              <h3>{{ h.name }}</h3>
              <div class="muted">📍 {{ h.city }}</div>
              <p class="desc">{{ h.description }}</p>
              <div class="chips">
                @for (a of h.amenities; track a) { <span class="chip">{{ icon(a) }} {{ a }}</span> }
              </div>
              <div class="row-between footer-row">
                <div>
                  <strong class="price">{{ h.pricePerNight | currency: 'INR' : 'symbol' : '1.0-0' }}</strong>
                  <span class="muted small"> / night</span>
                </div>
                <a class="btn btn-small" [routerLink]="['/hotels', h.id]" [queryParams]="stayParams">
                  {{ h.roomsLeft === 0 ? 'See options' : 'View rooms' }}
                </a>
              </div>
            </div>
          </article>
        }
      </div>
    }
  `,
})
export class HomeComponent implements OnInit {
  private api = inject(ApiService);

  popularCities = ['Mumbai', 'Goa', 'Jaipur', 'Udaipur', 'Pune'];
  skeletons = [1, 2, 3, 4, 5, 6];

  city = '';
  checkIn = '';
  checkOut = '';
  today = todayIso();
  sort = 'recommended';

  hotels: Hotel[] = [];
  loading = false;
  error = '';
  stayParams: Params = {};
  nights = 0;

  icon = amenityIcon;

  ngOnInit(): void {
    this.search();
  }

  get sorted(): Hotel[] {
    const list = [...this.hotels];
    switch (this.sort) {
      case 'priceAsc':
        return list.sort((a, b) => a.pricePerNight - b.pricePerNight);
      case 'priceDesc':
        return list.sort((a, b) => b.pricePerNight - a.pricePerNight);
      case 'name':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      default:
        // Available hotels first when dates are selected (sort is stable).
        return list.sort((a, b) => Number(a.roomsLeft === 0) - Number(b.roomsLeft === 0));
    }
  }

  onCheckInChange(): void {
    if (this.checkIn && (!this.checkOut || this.checkOut <= this.checkIn)) {
      this.checkOut = nextDayIso(this.checkIn);
    }
  }

  pickCity(c: string): void {
    this.city = c;
    this.search();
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

  search(): void {
    this.error = '';
    if (!!this.checkIn !== !!this.checkOut) {
      this.error = 'Please select both check-in and check-out dates.';
      return;
    }
    if (this.checkIn) {
      if (this.checkIn < this.today) {
        this.error = 'Check-in date cannot be in the past.';
        return;
      }
      if (this.checkOut <= this.checkIn) {
        this.error = 'Check-out must be after check-in.';
        return;
      }
    }

    this.loading = true;
    this.api.searchHotels(this.city.trim(), this.checkIn, this.checkOut).subscribe({
      next: (hotels) => {
        this.hotels = hotels;
        this.stayParams = this.checkIn ? { checkIn: this.checkIn, checkOut: this.checkOut } : {};
        this.nights = nightsBetween(this.checkIn, this.checkOut);
        this.loading = false;
      },
      error: (e) => {
        this.error = errorMessage(e);
        this.hotels = [];
        this.loading = false;
      },
    });
  }
}