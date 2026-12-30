CREATE TABLE visit_totals (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL DEFAULT '',
  today INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0
);

INSERT INTO visit_totals (id) VALUES (1);

CREATE TABLE visit_sessions (
  token TEXT PRIMARY KEY NOT NULL,
  last_seen INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX visit_sessions_last_seen ON visit_sessions (last_seen);
