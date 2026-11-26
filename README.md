# Hotel Booking Portal

A full-stack hotel booking app: search hotels by city and dates, see live availability and the total price, book a room, then look up or cancel the booking with its reference and email.

**Stack:** Java 17 + Spring Boot 3 · Angular 18 · MySQL 8 (Flyway migrations)

## Features

- Browse and search hotels by city and check-in/check-out dates
- Hotel details with amenities, nightly price, and available rooms for the chosen dates
- Booking with name and email; the total is calculated on the backend and shown before confirming
- Unique booking reference (`HB-XXXXXXXX`) on confirmation
- Retrieve a booking by reference + email, and cancel it (cancelling releases the room)
- Validation on both frontend and backend, with consistent JSON error responses
- **Surprise feature: smart alternatives when sold out** (see below)
- Extras: low-stock badge ("Only 2 left") and "Add to calendar" (.ics download)

### Surprise feature: smart alternatives when sold out

If a hotel has no room for the requested dates, the app suggests the nearest check-in date (within 14 days either side, same length of stay) that has a free room, plus other hotels in the same city that are available for the original dates. One click applies the suggested dates. Details are in DESIGN.md.

## Prerequisites

| Tool | Version |
|------|---------|
| JDK | 17 or 21 |
| Maven | 3.9+ |
| Node.js | 18.19+ or 20+ |
| Angular CLI | 18 (`npm i -g @angular/cli@18`) |
| Docker | for MySQL (or use a local MySQL 8 instead) |

## Run locally

### 1. Database

```bash
cp .env.example .env          # then edit DB_PASSWORD
docker compose up -d
```

This starts MySQL 8 on port 3306 and creates the `hotel_booking` database. Tables and sample data (6 hotels) are created automatically by Flyway when the backend starts (`backend/src/main/resources/db/migration`).

Using your own MySQL instead? Create an empty database named `hotel_booking`, and set `DB_USER` / `DB_PASSWORD` as environment variables.

### 2. Backend

```bash
cd backend
export DB_PASSWORD=changeme       # PowerShell: $env:DB_PASSWORD="changeme"
mvn spring-boot:run
```

API runs at http://localhost:8080. Use the same password you put in `.env`.

### 3. Frontend

```bash
cd frontend
npm install
ng serve
```

Open http://localhost:4200.

### 4. Tests

```bash
cd backend
mvn test
```

The tests are unit tests (no database needed) and cover pricing, date validation, and availability rules including overlapping stays.

## API summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/hotels?city=&checkIn=&checkOut=` | Search hotels; adds `roomsLeft` when dates are given |
| GET | `/api/hotels/{id}` | Hotel details |
| GET | `/api/hotels/{id}/availability?checkIn=&checkOut=` | Availability, total, and sold-out suggestions |
| POST | `/api/bookings` | Create a booking |
| GET | `/api/bookings/{reference}?email=` | Retrieve a booking |
| POST | `/api/bookings/{reference}/cancel?email=` | Cancel a booking |
| GET | `/api/bookings/{reference}/calendar?email=` | Download .ics file |

Dates use `yyyy-MM-dd`. Errors share one shape: `{ timestamp, status, error, message, fieldErrors? }`.

## Assumptions

- A stay occupies the nights **[check-in, check-out)**. The check-out day is not occupied, so two stays overlap only if they share at least one night. One guest can check out on the day another checks in.
- One room category per hotel. Each hotel has a fixed `total_rooms`; a booking reserves one room for every night of the stay.
- Maximum stay is 30 nights. Check-in may be today but not in the past (server clock).
- Currency is INR. There is no tax or fee calculation.
- Bookings are looked up by reference + email (case-insensitive email). There is no authentication.
- A stay can be cancelled until its check-in date has passed. Cancelled bookings stay in the database with status `CANCELLED`.
- No emails are actually sent; the "confirmation" is the confirmation page.

## Testing the main flow

1. Search "Mumbai" with future dates and open a hotel.
2. Book a room and note the reference.
3. Open **My booking**, look it up, and cancel it.
4. Sold-out demo: Tech Park Suites (Pune) has 2 rooms. Book it twice for the same dates, then check availability again to see suggestions.

Screenshots / demo recording: see `docs/screenshots/`.

## AI assistance disclosure

I used an AI assistant (Claude) significantly while building this project, mainly for generating the initial code structure, the booking/availability logic, the Angular components, and drafts of these documents. I reviewed the code, ran and tested it, and can explain the design and implementation.

## Time spent

Approximately **X hours** (fill in honestly: setup, backend, frontend, testing, documentation).

## Unfinished items / known limitations

- No concurrency integration test (the locking approach is explained in DESIGN.md but not load-tested).
- No frontend automated tests.
- No email sending, authentication, rate limiting, or payment (out of scope).
- See "Limitations and improvements" in DESIGN.md.