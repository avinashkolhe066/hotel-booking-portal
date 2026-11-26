CREATE TABLE hotels (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(150)  NOT NULL,
    city            VARCHAR(100)  NOT NULL,
    address         VARCHAR(255),
    description     TEXT,
    amenities       VARCHAR(500),
    image_url       VARCHAR(500),
    price_per_night DECIMAL(10,2) NOT NULL,
    total_rooms     INT           NOT NULL,
    CONSTRAINT chk_price CHECK (price_per_night > 0),
    CONSTRAINT chk_rooms CHECK (total_rooms > 0),
    INDEX idx_hotels_city (city)
);

-- One row per hotel per night. Missing row = 0 rooms booked.
CREATE TABLE room_inventory (
    hotel_id     BIGINT NOT NULL,
    stay_date    DATE   NOT NULL,
    booked_rooms INT    NOT NULL DEFAULT 0,
    PRIMARY KEY (hotel_id, stay_date),
    CONSTRAINT fk_inventory_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id),
    CONSTRAINT chk_booked CHECK (booked_rooms >= 0)
);

CREATE TABLE bookings (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    reference    VARCHAR(20)   NOT NULL UNIQUE,
    hotel_id     BIGINT        NOT NULL,
    guest_name   VARCHAR(100)  NOT NULL,
    guest_email  VARCHAR(150)  NOT NULL,
    check_in     DATE          NOT NULL,
    check_out    DATE          NOT NULL,
    nights       INT           NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    status       VARCHAR(20)   NOT NULL DEFAULT 'CONFIRMED',
    created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP     NULL,
    CONSTRAINT fk_booking_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id),
    CONSTRAINT chk_dates CHECK (check_out > check_in),
    INDEX idx_booking_lookup (reference, guest_email)
);