# Hotel Booking Portal

A full-stack hotel booking application. Search hotels by city and dates, see live availability and the total price, book a room, then look up or cancel the booking using its reference and email.

**Stack:** Java 17 · Spring Boot 3 · Angular 18 · MySQL 8 (Flyway migrations)

> Interview assignment submission. Design discussion is in [DESIGN.md](DESIGN.md).

---

## Table of contents

1. [Features](#features)
2. [Surprise feature](#surprise-feature-smart-alternatives-when-sold-out)
3. [Project structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Run locally](#run-locally)
6. [Running the tests](#running-the-tests)
7. [API summary](#api-summary)
8. [Booking rules and assumptions](#booking-rules-and-assumptions)
9. [Sample data](#sample-data)
10. [Try the main flow](#try-the-main-flow)
11. [Screenshots / demo](#screenshots--demo)
12. [Troubleshooting](#troubleshooting)
13. [AI assistance disclosure](#ai-assistance-disclosure)
14. [Time spent](#time-spent)
15. [Unfinished items and known limitations](#unfinished-items-and-known-limitations)

---

## Features

**Core**

- Browse hotels with name, location, description, amenities and price per night
- Search by city and select check-in / check-out dates
- Hotel details with the rooms available for the chosen dates
- Book one room with name and email; the **total is calculated on the backend** and shown before confirming
- Unique booking reference on confirmation (format `HB-XXXXXXXX`)
- Retrieve a booking by reference + email, and cancel it (cancelling releases the room)
- Validation on both frontend and backend, with one consistent JSON error shape

**Extras**

- Low-stock badge (e.g. "Only 2 left")
- **Add to calendar** — download the stay as an `.ics` file
- **PDF receipt** download for a booking (confirmed or cancelled)

---

## Surprise feature: smart alternatives when sold out

When a hotel has no room for the requested dates, a dead-end "sold out" message isn't very useful. Instead the app suggests:

1. **The nearest check-in date** (within ±14 days, same length of stay) that has a free room. One click applies the suggested dates.
2. **Other hotels in the same city** that are available for the original dates.

The logic lives in `AvailabilityService` and is returned as part of the availability endpoint. Full rationale and implementation notes are in DESIGN.md.

---

## Project structure

```
.
├── backend/                         Spring Boot application
│   └── src/
│       ├── main/java/com/avi/hotelbooking/
│       │   ├── controller/          REST controllers (Hotel, Booking)
│       │   ├── service/             Business logic (Booking, Pricing, Availability,
│       │   │                        Hotel, Calendar, Receipt)
│       │   ├── repository/          Spring Data JPA repositories
│       │   ├── entity/              JPA entities (Hotel, Booking, RoomInventory)
│       │   ├── dto/                 Request / response objects
│       │   ├── exception/           Domain exceptions + GlobalExceptionHandler
│       │   └── config/              CORS and app configuration
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── db/migration/        Flyway: V1 schema, V2 sample data, V3 images
│       └── test/java/...            Unit tests
├── frontend/                        Angular 18 app
│   ├── public/images/               Hotel images
│   └── src/app/
│       ├── pages/                   home, hotel-details, booking-confirm, manage-booking
│       ├── components/              booking-summary
│       ├── services/                api.service, booking-store, utils
│       └── models/                  TypeScript interfaces
├── README.md
└── DESIGN.md
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| JDK | 17 or 21 |
| Maven | 3.9+ |
| Node.js | 18.19+ or 20+ |
| Angular CLI | Optional (`npx ng serve` uses the local copy) |
| MySQL | 8.x, running locally on port 3306 |

---

## Run locally

### 1. Database

Make sure MySQL 8 is installed and running on port **3306**, then create an empty database:

```sql
CREATE DATABASE hotel_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

You can run this in MySQL Workbench or the command line (`mysql -u root -p`).

Tables and sample data are created automatically by **Flyway** when the backend first starts, so no manual SQL is needed beyond creating the empty database. The migration scripts are in `backend/src/main/resources/db/migration/` if you'd rather run them by hand.

The backend connects as `DB_USER` (default `root`) with the password in `DB_PASSWORD`, set in the next step.

### 2. Backend

Open a terminal (PowerShell on Windows, any shell on macOS/Linux) and run:

**Windows (PowerShell)**

```powershell
cd backend            # from the project root
$env:DB_PASSWORD="root"
mvn spring-boot:run
```

**macOS / Linux**

```bash
cd backend            # from the project root
export DB_PASSWORD=root
mvn spring-boot:run
```

Run these from the project root (the folder that contains `backend/` and `frontend/`), and use the password of your MySQL user (`root` above is just the local example).

Wait until the console shows `Started HotelBookingApplication`. The API is then available at **http://localhost:8080**. On the first start Flyway creates the tables and inserts the sample hotels.

> `$env:DB_PASSWORD` only lasts for the current PowerShell window. If you open a new terminal, set it again before running `mvn spring-boot:run`.

| Variable | Default | Purpose |
|----------|---------|---------|
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | *(none, required)* | MySQL password |

No credentials are committed to the repository; the password is read from the environment only.

Quick check that the backend is up: open http://localhost:8080/api/hotels in a browser. You should see a JSON list of hotels.

### 3. Frontend

Open a **second** terminal (keep the backend running in the first one):

```powershell
cd frontend           # from the project root
npm install        # first time only
npx ng serve
```

`npx ng serve` uses the Angular CLI from the project's `node_modules`, so you don't need to install the CLI globally.

Open **http://localhost:4200** once the terminal shows `Compiled successfully`.

The frontend calls the API at `http://localhost:8080/api` (see `frontend/src/app/services/api.service.ts`). CORS for the Angular dev server is configured in `CorsConfig`.

### Quick start summary

| Step | Terminal | Command |
|------|----------|---------|
| 1. Database | n/a | Start MySQL and create the `hotel_booking` database (first time only) |
| 2. Backend | Terminal 1 | `cd backend` → `$env:DB_PASSWORD="root"` → `mvn spring-boot:run` |
| 3. Frontend | Terminal 2 | `cd frontend` → `npx ng serve` |
| 4. Open app | Browser | http://localhost:4200 |

To stop everything, press `Ctrl + C` in each terminal.

---

## Running the tests

```bash
cd backend
mvn test
```

These are unit tests and **need no database**. They cover:

| Test class | What it verifies |
|------------|------------------|
| `PricingServiceTest` | Night count, total = nights × price, check-in today allowed, past check-in rejected, check-out not after check-in rejected, maximum stay enforced |
| `AvailabilityServiceTest` | All rooms free when nothing is booked, tightest night governs a multi-night stay, one sold-out night makes the whole stay unavailable, check-out day doesn't block the next check-in, never returns a negative count |
| `ReceiptServiceTest` | PDF is generated for confirmed and cancelled bookings |

---

## API summary

Base URL: `http://localhost:8080/api` · Dates use `yyyy-MM-dd`.

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/hotels?city=&checkIn=&checkOut=` | Search hotels; includes `roomsLeft` when dates are supplied |
| `GET` | `/hotels/{id}` | Hotel details |
| `GET` | `/hotels/{id}/availability?checkIn=&checkOut=` | Availability, total price, and sold-out suggestions |
| `POST` | `/bookings` | Create a booking |
| `GET` | `/bookings/{reference}?email=` | Retrieve a booking |
| `POST` | `/bookings/{reference}/cancel?email=` | Cancel a booking |
| `GET` | `/bookings/{reference}/calendar?email=` | Download `.ics` calendar file |
| `GET` | `/bookings/{reference}/receipt?email=` | Download PDF receipt |

**Create booking example**

```bash
curl -X POST http://localhost:8080/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
        "hotelId": 1,
        "guestName": "Asha Patel",
        "guestEmail": "asha@example.com",
        "checkIn": "2027-01-10",
        "checkOut": "2027-01-13"
      }'
```

**Error format** — every error uses the same shape:

```json
{
  "timestamp": "2026-11-26T10:15:30Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Check-out must be after check-in",
  "fieldErrors": { "guestEmail": "must be a well-formed email address" }
}
```

`fieldErrors` is present only for field-level validation failures.

---

## Booking rules and assumptions

- **Overlapping stays:** a stay occupies the nights **[check-in, check-out)**. The check-out day is *not* occupied, so two stays overlap only if they share at least one night. One guest can check out on the same day another checks in.
- **Availability model:** each hotel has a fixed `total_rooms`. A booking reserves one room for **every night** of the stay in the `room_inventory` table (one row per hotel per night; a missing row means 0 rooms booked). A stay is bookable only if *every* night has a free room.
- **Single room category** per hotel; one room per booking.
- **Date validation:** check-out must be after check-in; check-in may be today but not in the past (server clock); maximum stay is 30 nights.
- **Pricing:** `total = nights × price_per_night`, always calculated on the backend. Currency is INR; no taxes or fees.
- **Cancellation:** allowed until the check-in date has passed. Cancelling decrements the booked count for each night of the stay. Cancelled bookings stay in the database with status `CANCELLED`.
- **Concurrency:** booking and cancelling take a pessimistic write lock, so two users booking the last room at the same time cannot both succeed. See "Simultaneous bookings" in DESIGN.md.
- **Lookup:** by reference + email (email is case-insensitive). There is no authentication.
- **No real emails** are sent; the confirmation is the confirmation page (plus downloadable receipt / calendar file).

---

## Sample data

Six hotels are inserted by migration `V2__sample_data.sql` (images are set by `V3__hotel_images.sql`):

| # | Hotel | City | Price / night (INR) | Rooms |
|---|-------|------|--------------------:|------:|
| 1 | Marine Drive Grand | Mumbai | 7,500 | 5 |
| 2 | Juhu Beach Resort | Mumbai | 5,200 | 4 |
| 3 | Pink City Haveli | Jaipur | 4,200 | 3 |
| 4 | Lakeview Palace Inn | Udaipur | 6,100 | 3 |
| 5 | Baga Breeze Stay | Goa | 3,300 | 6 |
| 6 | Tech Park Suites | Pune | 3,900 | 2 |

To reset the data, drop and recreate the `hotel_booking` database and restart the backend.

---

## Try the main flow

1. Search **"Mumbai"** with future check-in and check-out dates, then open a hotel.
2. Review the nightly price and the total, then book with a name and email. Note the booking reference.
3. Open **My booking**, enter the reference and email, and cancel the booking. The room becomes available again.
4. **Surprise feature demo:** *Tech Park Suites* (Pune) has only 2 rooms. Book it twice for the same dates, then check availability for those dates again — you'll see alternative dates and other hotels suggested.

---

## Screenshots / demo

Screenshots and a short recording of the main flow are in `docs/screenshots/`.

<!-- Add image links here, for example:
![Search results](docs/screenshots/01-search.png)
![Booking summary](docs/screenshots/02-booking.png)
![Confirmation](docs/screenshots/03-confirmation.png)
![Sold-out suggestions](docs/screenshots/04-alternatives.png)
-->

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Access denied for user` on backend start | `DB_PASSWORD` must match your MySQL user's password. Set it again in the current terminal (`$env:DB_PASSWORD="..."`) and restart the backend. |
| `Communications link failure` | MySQL isn't running or isn't on port 3306, or the `hotel_booking` database doesn't exist yet. Start MySQL and check the database exists. |
| Flyway validation error | The schema was modified by hand. Recreate the database and restart. |
| Frontend shows network errors | Make sure the backend is running on port 8080. |
| Port already in use | Stop the other process, or change `server.port` / run `ng serve --port 4300` (and update CORS in `CorsConfig`). |

---

## AI assistance disclosure

I used an AI assistant (Claude) significantly while building this project, mainly for generating the initial code structure, the booking/availability logic, the Angular components, and drafts of the documentation. I reviewed the code, ran and tested it, and can explain the design and implementation.

---

## Time spent

Approximately **10 hours**

---

## Unfinished items and known limitations

- No concurrency integration test; the locking approach is explained in DESIGN.md but not load-tested.
- No frontend automated tests.
- No real email sending, authentication, rate limiting or payments (out of scope for the assignment).
- API base URL is hard-coded for local development rather than driven by an Angular environment file.
- See "Limitations and improvements" in DESIGN.md.