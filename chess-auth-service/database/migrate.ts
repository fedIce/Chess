import Database from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

const DATABASE_PATH = process.env.DATABASE_PATH || './database/chess_auth.db';

function runMigrations() {
  console.log('Starting database migrations...');

  // Ensure database directory exists
  const dbDir = path.dirname(DATABASE_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
    console.log(`Created database directory: ${dbDir}`);
  }

  // Open database connection
  const db = new Database(DATABASE_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  console.log(`Database opened at: ${DATABASE_PATH}`);

  // Create migrations tracking table if it doesn't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Get list of already applied migrations
  const appliedMigrations = new Set(
    db.prepare('SELECT name FROM _migrations').all().map((row: any) => row.name)
  );

  // Get all migration files sorted by name
  const migrationsDir = path.join(__dirname, 'migrations');
  const migrationFiles = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  console.log(`Found ${migrationFiles.length} migration file(s)`);

  let migrationsRun = 0;

  for (const migrationFile of migrationFiles) {
    if (appliedMigrations.has(migrationFile)) {
      console.log(`⏭ Skipping already applied: ${migrationFile}`);
      continue;
    }

    const migrationPath = path.join(migrationsDir, migrationFile);
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log(`Executing migration: ${migrationFile}`);

    try {
      db.exec(migrationSQL);

      // Record the migration as applied
      db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(migrationFile);

      console.log(`✓ ${migrationFile} completed successfully`);
      migrationsRun++;
    } catch (error) {
      console.error(`✗ Migration ${migrationFile} failed:`, error);
      process.exit(1);
    }
  }

  // Verify tables
  const tables = db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name != '_migrations'
    ORDER BY name
  `).all();

  console.log('\nDatabase tables:');
  tables.forEach((table: any) => {
    console.log(`  - ${table.name}`);
  });

  db.close();

  if (migrationsRun === 0) {
    console.log('\nNo new migrations to apply.');
  } else {
    console.log(`\n${migrationsRun} migration(s) applied successfully!`);
  }
}

runMigrations();
