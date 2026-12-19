CREATE TABLE IF NOT EXISTS stay_feedback (
 id TEXT PRIMARY KEY,
 note TEXT NOT NULL,
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
