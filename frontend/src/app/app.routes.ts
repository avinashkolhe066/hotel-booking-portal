import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { HotelDetailsComponent } from './pages/hotel-details/hotel-details.component';
import { BookingConfirmComponent } from './pages/booking-confirm/booking-confirm.component';
import { ManageBookingComponent } from './pages/manage-booking/manage-booking.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'hotels/:id', component: HotelDetailsComponent },
  { path: 'confirmation/:reference', component: BookingConfirmComponent },
  { path: 'manage', component: ManageBookingComponent },
  { path: '**', redirectTo: '' },
];