-- One row per vendor request. expires_at is NULL once the organizer confirms it.
CREATE TABLE holds (
  id TEXT PRIMARY KEY,
  show TEXT NOT NULL,
  name TEXT NOT NULL,
  business TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER
);
CREATE INDEX holds_show ON holds (show, created_at);

-- One row per held table. The primary key is what stops two vendors from
-- holding the same table, even when their requests arrive together.
CREATE TABLE hold_tables (
  show TEXT NOT NULL,
  number INTEGER NOT NULL,
  hold_id TEXT NOT NULL REFERENCES holds (id) ON DELETE CASCADE,
  PRIMARY KEY (show, number)
);
CREATE INDEX hold_tables_hold ON hold_tables (hold_id);

CREATE TABLE giveaways (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_es TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'drawn')),
  created_at INTEGER NOT NULL,
  drawn_at INTEGER
);

CREATE TABLE entries (
  id TEXT PRIMARY KEY,
  giveaway_id TEXT NOT NULL REFERENCES giveaways (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  rank INTEGER,
  winner INTEGER NOT NULL DEFAULT 0,
  UNIQUE (giveaway_id, email)
);
