import * as SQLite from 'expo-sqlite';

// --- Embedded Migrations ---

// To add a new migration:
// 1. Add a new string to this array containing your SQL.
// 2. The array index is the version number.
const MIGRATIONS: string[] = [
  // Version 1: Initial Schema
  `
    CREATE TABLE accounts (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      mask TEXT,
      type TEXT,
      balance REAL
    );

    CREATE TABLE transactions (
      id TEXT PRIMARY KEY NOT NULL,
      accountId TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT,
      isRecurring BOOLEAN DEFAULT 0,
      FOREIGN KEY (accountId) REFERENCES accounts(id)
    );

    CREATE TABLE categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT
    );

    CREATE TABLE mood_checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mood INTEGER NOT NULL, -- 1-5 scale
      note TEXT,
      date TEXT NOT NULL
    );

    CREATE TABLE settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    INSERT INTO settings (key, value) VALUES ('isLearningEnabled', 'true');
  `,
  // Version 2: Add Payday Plans
  `
    CREATE TABLE payday_plans (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      incomeAmount REAL NOT NULL,
      priorities TEXT NOT NULL -- Stored as a JSON string
    );
  `,
  // Version 3: Add Budget Goals
  `
    CREATE TABLE goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      target_date TEXT,
      icon TEXT,
      color TEXT,
      archived INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX idx_goals_archived ON goals(archived);
  `
];

// --- Migration Runner ---

const db = SQLite.openDatabase('tally.db');

/**
 * A promise-based wrapper for executing a single SQL statement.
 */
const executeSqlAsync = (tx: SQLite.SQLTransaction, sql: string, params: any[] = []): Promise<SQLite.SQLResultSet> => {
  return new Promise((resolve, reject) => {
    tx.executeSql(
      sql,
      params,
      (_, resultSet) => resolve(resultSet),
      (_, error) => {
        reject(error);
        return false; // Stop the transaction on error
      }
    );
  });
};

/**
 * Runs all pending database migrations.
 * This is designed to be safe to call on every app startup.
 */
export const runMigrations = async (): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.transactionAsync(async tx => {
      try {
        // 1. Create the versions table if it doesn't exist.
        await executeSqlAsync(
          tx,
          'CREATE TABLE IF NOT EXISTS db_versions (version INTEGER PRIMARY KEY NOT NULL);'
        );

        // 2. Get the current database version.
        const versionResult = await executeSqlAsync(tx, 'SELECT MAX(version) as version FROM db_versions;');
        let currentVersion = versionResult.rows.length > 0 ? versionResult.rows.item(0).version || 0 : 0;
        
        console.log(`Database current version: ${currentVersion}`);

        // 3. Apply all pending migrations.
        for (let i = currentVersion; i < MIGRATIONS.length; i++) {
          const migrationVersion = i + 1;
          const migrationSql = MIGRATIONS[i];
          
          console.log(`Running migration ${migrationVersion}...`);

          // Split SQL into individual statements and execute them.
          const statements = migrationSql.split(';').map(s => s.trim()).filter(Boolean);
          for (const statement of statements) {
            await executeSqlAsync(tx, statement);
          }

          // 4. Update the database version.
          await executeSqlAsync(tx, 'INSERT INTO db_versions (version) VALUES (?);', [migrationVersion]);
          
          console.log(`Migration ${migrationVersion} successful.`);
        }
        
        console.log("All migrations are up to date.");

      } catch (error) {
        console.error("Migration failed:", error);
        // The transaction will be rolled back automatically on error.
        throw error; // Re-throw to allow outer promise to reject
      }
    },
    /* onTransactionError */
    (error) => {
      console.error("Transaction error during migration:", error);
      reject(error)
    },
    /* onTransactionSuccess */
    () => {
      resolve();
    });
  });
};
