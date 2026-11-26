export interface Hotel {
  id: number;
  name: string;
  city: string;
  address: string;
  description: string;
  amenities: string[];
  imageUrl: string;
  pricePerNight: number;
  totalRooms: number;
  roomsLeft: number | null;
}

export interface Availability {
  hotel: Hotel;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalAmount: number;
  roomsLeft: number;
  available: boolean;
  suggestedCheckIn: string | null;
  suggestedCheckOut: string | null;
  alternativeHotels: Hotel[];
}

export interface BookingRequest {
  hotelId: number;
  guestName: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
}

export interface Booking {
  reference: string;
  hotelId: number;
  hotelName: string;
  city: string;
  guestName: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalAmount: number;
  status: 'CONFIRMED' | 'CANCELLED';
  createdAt: string;
}