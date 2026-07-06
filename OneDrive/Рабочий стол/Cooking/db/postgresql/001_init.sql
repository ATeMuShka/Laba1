CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chefs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    photo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rental_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    chef_id UUID NOT NULL REFERENCES chefs(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL CHECK (ends_at > starts_at),
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    remaining_seats INTEGER NOT NULL CHECK (remaining_seats >= 0),
    status VARCHAR(32) NOT NULL CHECK (status IN ('available','cancelled')),
    cancellation_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (remaining_seats <= capacity)
);

CREATE TABLE IF NOT EXISTS slot_rental_options (
    slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
    rental_option_id UUID NOT NULL REFERENCES rental_options(id) ON DELETE RESTRICT,
    available_quantity INTEGER NOT NULL CHECK (available_quantity >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (slot_id, rental_option_id)
);

CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(128) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    status VARCHAR(32) NOT NULL CHECK (status IN ('active','cancelled_by_client','cancelled_by_studio','conducted','no_show')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    CONSTRAINT bookings_cancelled_by_studio_reason CHECK (
        (status = 'cancelled_by_studio' AND cancellation_reason IS NOT NULL AND length(trim(coalesce(cancellation_reason, ''))) > 0)
        OR status <> 'cancelled_by_studio'
    )
);

INSERT INTO customers (username, password_hash, full_name)
VALUES ('demo', '$2a$10$wIkD.exzcnyAd01CZEEU9uuZcZdm764LgOh.JTMyB2jIAguaPiR12', 'Demo Клиент')
ON CONFLICT (username) DO NOTHING;

INSERT INTO programs (title, description)
VALUES ('Сырная гастрономия', 'Практический мастер-класс по сырной гастрономии.')
ON CONFLICT DO NOTHING;

INSERT INTO chefs (full_name, photo_url)
VALUES ('Анна Петрова', 'https://example.com/photos/anna.jpg')
ON CONFLICT DO NOTHING;

INSERT INTO rental_options (name, unit, price)
VALUES
  ('Кухонный набор', 'шт', 1200.00),
  ('Папка с рецептами', 'шт', 500.00)
ON CONFLICT DO NOTHING;

DO $$
DECLARE
  program_id UUID;
  chef_id UUID;
  slot_id UUID;
  option1 UUID;
  option2 UUID;
BEGIN
  SELECT id INTO program_id FROM programs WHERE title = 'Сырная гастрономия' LIMIT 1;
  SELECT id INTO chef_id FROM chefs WHERE full_name = 'Анна Петрова' LIMIT 1;
  SELECT id INTO option1 FROM rental_options WHERE name = 'Кухонный набор' LIMIT 1;
  SELECT id INTO option2 FROM rental_options WHERE name = 'Папка с рецептами' LIMIT 1;

  IF program_id IS NOT NULL AND chef_id IS NOT NULL THEN
    INSERT INTO slots (program_id, chef_id, title, starts_at, ends_at, capacity, remaining_seats, status, description)
    VALUES (program_id, chef_id, 'Сырные гастрономические эксперименты', now() + interval '2 day', now() + interval '2 day' + interval '2 hours', 8, 4, 'available', 'Изучите сырную гастрономию и создайте собственный набор закусок.')
    ON CONFLICT DO NOTHING;
  END IF;

  SELECT id INTO slot_id FROM slots WHERE title = 'Сырные гастрономические эксперименты' LIMIT 1;
  IF slot_id IS NOT NULL AND option1 IS NOT NULL AND option2 IS NOT NULL THEN
    INSERT INTO slot_rental_options (slot_id, rental_option_id, available_quantity)
    VALUES (slot_id, option1, 2)
    ON CONFLICT DO NOTHING;
    INSERT INTO slot_rental_options (slot_id, rental_option_id, available_quantity)
    VALUES (slot_id, option2, 4)
    ON CONFLICT DO NOTHING;
  END IF;
END$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_bookings_per_slot_customer
    ON bookings(slot_id, customer_id)
    WHERE status = 'active';

CREATE TABLE IF NOT EXISTS booking_rental_options (
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    rental_option_id UUID NOT NULL REFERENCES rental_options(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity >= 1),
    PRIMARY KEY (booking_id, rental_option_id)
);

CREATE TABLE IF NOT EXISTS booking_allergies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    allergy_text TEXT NOT NULL CHECK (length(trim(allergy_text)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS booking_cancellations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    reason_code VARCHAR(64) NOT NULL,
    reason_text TEXT NOT NULL CHECK (length(trim(reason_text)) > 0),
    cancelled_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_slots_status_starts_at ON slots(status, starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_slot_status ON bookings(slot_id, status);
