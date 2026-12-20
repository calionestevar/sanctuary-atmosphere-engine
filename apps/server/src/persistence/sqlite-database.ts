import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const CURRENT_SCHEMA_VERSION = 3;

const DEFAULT_DATABASE_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../../.data/instances.sqlite",
);

export type SqliteConnection = InstanceType<typeof Database>;

/**
 * Owns the application's SQLite connection and schema migrations.
 *
 * Repositories receive this shared connection and must not independently
 * open, migrate, or close the database.
 */
export class SqliteDatabase {
  private readonly connection: SqliteConnection;

  constructor(
    databasePath = process.env.SANCTUARY_DATABASE_PATH
      ? resolve(process.env.SANCTUARY_DATABASE_PATH)
      : DEFAULT_DATABASE_PATH,
  ) {
    mkdirSync(dirname(databasePath), { recursive: true });

    this.connection = new Database(databasePath);

    try {
      this.connection.pragma("journal_mode = WAL");
      this.connection.pragma("synchronous = FULL");
      this.connection.pragma("foreign_keys = ON");
      this.connection.pragma("busy_timeout = 5000");

      this.migrate();
    } catch (error) {
      this.connection.close();
      throw error;
    }
  }

  get database(): SqliteConnection {
    return this.connection;
  }

  close(): void {
    if (this.connection.open) {
      this.connection.close();
    }
  }

  private migrate(): void {
    this.connection.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `);

    const migration = this.connection
      .prepare("SELECT MAX(version) AS version FROM schema_migrations")
      .get() as { version: number | null };

    const currentVersion = migration.version ?? 0;

    if (currentVersion > CURRENT_SCHEMA_VERSION) {
      throw new Error(
        `Database schema version ${currentVersion} is newer than this application supports (${CURRENT_SCHEMA_VERSION}).`,
      );
    }

    // Migration 1: environmental-instance persistence.
    if (currentVersion < 1) {
      const applyMigration = this.connection.transaction(() => {
        this.connection.exec(`
          CREATE TABLE environmental_instances (
            id TEXT PRIMARY KEY NOT NULL,
            environment_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            revision INTEGER NOT NULL CHECK (revision >= 0),
            status TEXT NOT NULL CHECK (status IN ('active', 'retired')),
            retired_at TEXT,
            simulated_at TEXT NOT NULL,
            time_rate REAL NOT NULL CHECK (time_rate > 0),
            paused INTEGER NOT NULL CHECK (paused IN (0, 1)),
            last_advanced_at TEXT NOT NULL,
            conditions_json TEXT NOT NULL
              CHECK (json_valid(conditions_json)),
            CHECK (
              (status = 'active' AND retired_at IS NULL)
              OR
              (status = 'retired' AND retired_at IS NOT NULL)
            )
          );
        `);

        this.connection
          .prepare(
            `INSERT INTO schema_migrations (version, applied_at)
            VALUES (?, ?)`,
          )
          .run(1, new Date().toISOString());
      });

      applyMigration.immediate();
    }

    // Migration 2: zones and their persistent/temporary assignments.
    const afterMigrationOne = this.connection
      .prepare("SELECT MAX(version) AS version FROM schema_migrations")
      .get() as { version: number | null };

    if ((afterMigrationOne.version ?? 0) < 2) {
      const applyMigration = this.connection.transaction(() => {
        this.connection.exec(`
          CREATE TABLE zones (
            id TEXT PRIMARY KEY NOT NULL
              CHECK (length(trim(id)) > 0),
            name TEXT NOT NULL
              CHECK (length(trim(name)) > 0),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            revision INTEGER NOT NULL
              CHECK (revision >= 0)
          );

          CREATE TABLE zone_assignments (
            id TEXT PRIMARY KEY NOT NULL
              CHECK (length(trim(id)) > 0),
            zone_id TEXT NOT NULL,
            instance_id TEXT NOT NULL,
            kind TEXT NOT NULL
              CHECK (kind IN ('persistent', 'temporary')),
            status TEXT NOT NULL
              CHECK (status IN ('active', 'ended')),
            activation_order INTEGER,
            created_at TEXT NOT NULL,
            ended_at TEXT,

            FOREIGN KEY (zone_id)
              REFERENCES zones(id)
              ON DELETE RESTRICT,

            FOREIGN KEY (instance_id)
              REFERENCES environmental_instances(id)
              ON DELETE RESTRICT,

            CHECK (
              (kind = 'persistent' AND activation_order IS NULL)
              OR
              (
                kind = 'temporary'
                AND activation_order IS NOT NULL
                AND activation_order > 0
              )
            ),

            CHECK (
              (status = 'active' AND ended_at IS NULL)
              OR
              (status = 'ended' AND ended_at IS NOT NULL)
            )
          );

          CREATE UNIQUE INDEX idx_zone_assignments_active_persistent
            ON zone_assignments(zone_id)
            WHERE kind = 'persistent' AND status = 'active';

          CREATE UNIQUE INDEX idx_zone_assignments_temporary_order
            ON zone_assignments(zone_id, activation_order)
            WHERE kind = 'temporary';

          CREATE INDEX idx_zone_assignments_zone_status
            ON zone_assignments(zone_id, status);
        `);

        this.connection
          .prepare(
            `INSERT INTO schema_migrations (version, applied_at)
            VALUES (?, ?)`,
          )
          .run(2, new Date().toISOString());
      });

      applyMigration.immediate();
    }

    // Migration 3: absolute simulated-time counter.
    const afterMigrationTwo = this.connection
      .prepare("SELECT MAX(version) AS version FROM schema_migrations")
      .get() as { version: number | null };

    if ((afterMigrationTwo.version ?? 0) < 3) {
      const applyMigration = this.connection.transaction(() => {
        this.connection.exec(`
          ALTER TABLE environmental_instances
          ADD COLUMN simulated_time_seconds REAL NOT NULL DEFAULT 0
            CHECK (simulated_time_seconds >= 0);
        `);

        this.connection
          .prepare(
            `INSERT INTO schema_migrations (version, applied_at)
            VALUES (?, ?)`,
          )
          .run(3, new Date().toISOString());
      });

      applyMigration.immediate();
    }
  }
}
