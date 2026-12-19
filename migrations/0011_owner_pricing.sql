CREATE TABLE IF NOT EXISTS booking_pricing (
 id INTEGER PRIMARY KEY CHECK (id=1),
 config TEXT NOT NULL,
 updated_at INTEGER NOT NULL,
 updated_by TEXT NOT NULL
);
