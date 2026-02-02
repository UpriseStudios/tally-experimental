-- Initial schema for the Tally database

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  mask TEXT,
  type TEXT,
  balance REAL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  accountId TEXT NOT NULL,
  amount REAL NOT NULL,
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  isRecurring BOOLEAN DEFAULT 0,
  FOREIGN KEY (accountId) REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  color TEXT
);

CREATE TABLE IF NOT EXISTS mood_checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mood INTEGER NOT NULL, -- 1-5 scale
  note TEXT,
  date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES ('isLearningEnabled', 'true');
