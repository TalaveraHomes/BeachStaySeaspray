CREATE TABLE IF NOT EXISTS memories (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 hometown TEXT NOT NULL,
 memory TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
 created INTEGER NOT NULL DEFAULT (unixepoch()),
 photo_count INTEGER NOT NULL DEFAULT 0 CHECK (photo_count BETWEEN 0 AND 3)
);
CREATE INDEX IF NOT EXISTS memories_status_date ON memories(status, created DESC);
CREATE TABLE IF NOT EXISTS memory_photos (
 entry_id TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
 position INTEGER NOT NULL CHECK (position BETWEEN 0 AND 2),
 jpg BLOB NOT NULL,
 PRIMARY KEY(entry_id, position)
);
CREATE TABLE IF NOT EXISTS guestbook_limits (
 client_key TEXT NOT NULL,
 window INTEGER NOT NULL,
 n INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(client_key, window)
);
