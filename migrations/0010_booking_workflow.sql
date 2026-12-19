CREATE TABLE IF NOT EXISTS stay_inquiries (
 id TEXT PRIMARY KEY, created INTEGER NOT NULL, check_in TEXT NOT NULL, check_out TEXT NOT NULL,
 guest_name TEXT NOT NULL, guest_email TEXT NOT NULL, guest_phone TEXT NOT NULL, guests INTEGER NOT NULL,
 notes TEXT NOT NULL, accepted_at INTEGER, stage TEXT NOT NULL DEFAULT 'requested',
 CHECK (stage IN ('requested','sending_offer','offer_sent','accepted','submitting','submitted'))
);
CREATE TABLE IF NOT EXISTS stay_offers (
 request_id TEXT PRIMARY KEY REFERENCES stay_inquiries(id), token_hash TEXT NOT NULL UNIQUE,
 nightly INTEGER NOT NULL, cleaning INTEGER NOT NULL, fees INTEGER NOT NULL, tax INTEGER NOT NULL,
 benchmark INTEGER, expires INTEGER NOT NULL, created INTEGER NOT NULL, approved_by TEXT NOT NULL
);
