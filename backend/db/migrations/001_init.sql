-- Nawala initial schema (PostgreSQL 14+).
-- Money is whole Indonesian rupiah. Timestamps are timestamptz (UTC over the API).

CREATE TABLE listings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  type             text NOT NULL CHECK (type IN ('destination', 'stay', 'food', 'activity')),
  name             text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
  summary          text NOT NULL CHECK (length(summary) BETWEEN 1 AND 300),
  description      text NOT NULL,
  province         text NOT NULL,
  city             text NOT NULL,
  latitude         double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude        double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  -- NULL prices mean "unknown"; 0 means free.
  price_min_idr    integer CHECK (price_min_idr >= 0),
  price_max_idr    integer CHECK (price_max_idr >= 0),
  price_unit       text CHECK (price_unit IN ('person', 'night', 'group')),
  duration_minutes integer CHECK (duration_minutes > 0),
  tags             text[] NOT NULL DEFAULT '{}',
  image_url        text,
  image_credit     text,
  source_url       text,
  is_published     boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT listings_price_complete CHECK (
    (price_min_idr IS NULL AND price_max_idr IS NULL AND price_unit IS NULL)
    OR (price_min_idr IS NOT NULL AND price_max_idr IS NOT NULL
        AND price_unit IS NOT NULL AND price_min_idr <= price_max_idr)
  )
);

CREATE INDEX listings_province_type_idx ON listings (province, type) WHERE is_published;
CREATE INDEX listings_tags_idx ON listings USING gin (tags);

CREATE TABLE itineraries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- SHA-256 of the edit-link and view-link tokens. The tokens are never stored.
  edit_token_hash bytea NOT NULL UNIQUE CHECK (octet_length(edit_token_hash) = 32),
  view_token_hash bytea NOT NULL UNIQUE CHECK (octet_length(view_token_hash) = 32),
  title           text NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  source          text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'ai')),
  start_date      date,
  day_count       integer NOT NULL CHECK (day_count BETWEEN 1 AND 14),
  travelers       integer NOT NULL DEFAULT 1 CHECK (travelers BETWEEN 1 AND 20),
  budget_idr      integer CHECK (budget_idr >= 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (edit_token_hash <> view_token_hash)
);

CREATE TABLE itinerary_items (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_id       uuid NOT NULL REFERENCES itineraries (id) ON DELETE CASCADE,
  -- NULL for a custom stop. Title is kept so a removed listing leaves the plan readable.
  listing_id         uuid REFERENCES listings (id) ON DELETE SET NULL,
  day_number         integer NOT NULL CHECK (day_number BETWEEN 1 AND 14),
  position           integer NOT NULL CHECK (position >= 0),
  title              text NOT NULL CHECK (length(title) BETWEEN 1 AND 160),
  note               text CHECK (length(note) <= 1000),
  start_time         time,
  duration_minutes   integer CHECK (duration_minutes BETWEEN 1 AND 1440),
  estimated_cost_idr integer CHECK (estimated_cost_idr >= 0),
  UNIQUE (itinerary_id, day_number, position)
);

CREATE INDEX itinerary_items_listing_idx ON itinerary_items (listing_id);

-- One row per AI attempt: backs the global daily cap and failure diagnosis.
-- Holds no prompt text or client identifiers.
CREATE TABLE ai_generations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_id  uuid REFERENCES itineraries (id) ON DELETE SET NULL,
  model         text NOT NULL,
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
  error_code    text,
  input_tokens  integer CHECK (input_tokens >= 0),
  output_tokens integer CHECK (output_tokens >= 0),
  created_at    timestamptz NOT NULL DEFAULT now(),
  finished_at   timestamptz
);

CREATE INDEX ai_generations_created_idx ON ai_generations (created_at);
