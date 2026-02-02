/**
* Adds the `goals` table to the database.
*/

-- A table to store user-defined budget goals
CREATE TABLE goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,                  -- e.g., "House Deposit", "New Car"
    target_amount REAL NOT NULL,           -- The amount the user wants to save
    current_amount REAL NOT NULL DEFAULT 0, -- The amount the user has currently saved
    start_date TEXT NOT NULL,              -- ISO 8601 date string when the goal was created
    target_date TEXT,                      -- Optional ISO 8601 date string for the goal deadline
    icon TEXT,                             -- Optional icon name for the goal
    color TEXT,                            -- Optional color for the goal
    archived INTEGER NOT NULL DEFAULT 0    -- 0 for active, 1 for archived
);

-- An index on the `archived` column to quickly filter out archived goals
CREATE INDEX idx_goals_archived ON goals(archived);
