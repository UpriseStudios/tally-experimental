-- Migration to add the payday_plans table

CREATE TABLE payday_plans (
  id TEXT PRIMARY KEY NOT NULL,
  date TEXT NOT NULL,
  incomeAmount REAL NOT NULL,
  priorities TEXT NOT NULL -- Stored as a JSON string
);
