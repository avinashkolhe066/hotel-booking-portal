import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Availability, Booking, BookingRequest, Hotel } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private readonly base = 'http://localhost:8080/api';

  searchHotels(city: string, checkIn: string, checkOut: string): Observable<Hotel[]> {
    let params = new HttpParams();
    if (city) params = params.set('city', city);
    if (checkIn && checkOut) params = params.set('checkIn', checkIn).set('checkOut', checkOut);
    return this.http.get<Hotel[]>(`${this.base}/hotels`, { params });
  }

  getHotel(id: number): Observable<Hotel> {
    return this.http.get<Hotel>(`${this.base}/hotels/${id}`);
  }

  getAvailability(id: number, checkIn: string, checkOut: string): Observable<Availability> {
    const params = new HttpParams().set('checkIn', checkIn).set('checkOut', checkOut);
    return this.http.get<Availability>(`${this.base}/hotels/${id}/availability`, { params });
  }

  createBooking(request: BookingRequest): Observable<Booking> {
    return this.http.post<Booking>(`${this.base}/bookings`, request);
  }

  getBooking(reference: string, email: string): Observable<Booking> {
    const params = new HttpParams().set('email', email);
    return this.http.get<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}`, { params });
  }

  cancelBooking(reference: string, email: string): Observable<Booking> {
    const params = new HttpParams().set('email', email);
    return this.http.post<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}/cancel`, null, { params });
  }

  calendarUrl(reference: string, email: string): string {
    return `${this.base}/bookings/${encodeURIComponent(reference)}/calendar?email=${encodeURIComponent(email)}`;
  }

  receiptUrl(reference: string, email: string): string {
    return `${this.base}/bookings/${encodeURIComponent(reference)}/receipt?email=${encodeURIComponent(email)}`;
  }
}