import { expect } from "chai";
import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { InstanceManager } from "@sanctuary/instance-manager";
import type {
  EnvironmentDefinition,
  EnvironmentalInstance,
} from "@sanctuary/environment-models";
import { SqliteDatabase } from "../src/persistence/sqlite-database.js";
import { SqliteInstanceRepository } from "../src/persistence/sqlite-instance-repository.js";

describe("SqliteInstanceRepository", () => {
  let temporaryDirectory: string;
  let databasePath: string;
  let database: SqliteDatabase;
  let repository: SqliteInstanceRepository;

  const createInstance = (): EnvironmentalInstance => ({
    id: "woodland-office",
    environmentId: "ancient-woodland",
    createdAt: "2026-12-06T12:00:00.000Z",
    updatedAt: "2026-12-06T12:00:00.000Z",
    revision: 0,
    status: "active",
    retiredAt: null,
    simulatedAt: "2026-12-06T12:00:00.000Z",
    simulatedTimeSeconds: 0,
    timeRate: 60,
    paused: false,
    lastAdvancedAt: "2026-12-06T12:00:00.000Z",
    conditions: {
      timeOfDayMinutes: 720,
      weather: "clear",
      wind: 0.18,
      temperatureCelsius: 18,
    },
  });

  async function expectToReject(operation: Promise<unknown>): Promise<void> {
    let rejected = false;

    try {
      await operation;
    } catch {
      rejected = true;
    }

    expect(rejected).to.equal(true);
  }

  beforeEach(() => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), "sanctuary-sqlite-test-"));
    databasePath = join(temporaryDirectory, "instances.sqlite");

    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);
  });

  afterEach(() => {
    database.close();
    rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  it("creates the database schema and records its migrations", () => {
    const database = new Database(databasePath, { readonly: true });

    try {
      const migrations = database
        .prepare("SELECT version FROM schema_migrations ORDER BY version")
        .all() as Array<{ version: number }>;

      const tables = database
        .prepare(
          `SELECT name FROM sqlite_master
          WHERE type = 'table' AND name IN (?, ?, ?)`,
        )
        .all("environmental_instances", "zones", "zone_assignments") as Array<{
        name: string;
      }>;

      expect(migrations.map((migration) => migration.version)).to.deep.equal([
        1, 2, 3,
      ]);

      expect(tables.map((table) => table.name).sort()).to.deep.equal([
        "environmental_instances",
        "zone_assignments",
        "zones",
      ]);
    } finally {
      database.close();
    }
  });

  it("migrates an existing v2 database and initializes simulated time to zero", async () => {
    const legacyDatabasePath = join(temporaryDirectory, "legacy-v2.sqlite");

    const legacyDatabase = new Database(legacyDatabasePath);

    try {
      legacyDatabase.exec(`
      CREATE TABLE schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );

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

      INSERT INTO schema_migrations (version, applied_at)
      VALUES
        (1, '2026-12-06T12:00:00.000Z'),
        (2, '2026-12-06T12:00:00.000Z');
    `);

      const existingInstance = createInstance();

      legacyDatabase
        .prepare(
          `
      INSERT INTO environmental_instances (
        id,
        environment_id,
        created_at,
        updated_at,
        revision,
        status,
        retired_at,
        simulated_at,
        time_rate,
        paused,
        last_advanced_at,
        conditions_json
      )
      VALUES (
        @id,
        @environmentId,
        @createdAt,
        @updatedAt,
        @revision,
        @status,
        @retiredAt,
        @simulatedAt,
        @timeRate,
        @paused,
        @lastAdvancedAt,
        @conditions
      )
    `,
        )
        .run({
          id: existingInstance.id,
          environmentId: existingInstance.environmentId,
          createdAt: existingInstance.createdAt,
          updatedAt: existingInstance.updatedAt,
          revision: existingInstance.revision,
          status: existingInstance.status,
          retiredAt: existingInstance.retiredAt,
          simulatedAt: existingInstance.simulatedAt,
          timeRate: existingInstance.timeRate,
          paused: Number(existingInstance.paused),
          lastAdvancedAt: existingInstance.lastAdvancedAt,
          conditions: JSON.stringify(existingInstance.conditions),
        });
    } finally {
      legacyDatabase.close();
    }

    // Open the legacy database through the current migration implementation.
    database.close();

    database = new SqliteDatabase(legacyDatabasePath);
    repository = new SqliteInstanceRepository(database.database);

    const migrations = database.database
      .prepare("SELECT version FROM schema_migrations ORDER BY version")
      .all() as Array<{ version: number }>;

    expect(migrations.map((migration) => migration.version)).to.deep.equal([
      1, 2, 3,
    ]);

    const loaded = await repository.loadAll();

    expect(loaded).to.have.length(1);
    expect(loaded[0]).to.deep.equal({
      ...createInstance(),
      simulatedTimeSeconds: 0,
    });

    const integrity = database.database
      .prepare("PRAGMA integrity_check")
      .all() as Array<{ integrity_check: string }>;

    expect(integrity).to.deep.equal([{ integrity_check: "ok" }]);
  });

  it("creates and loads an environmental instance", async () => {
    const instance = createInstance();

    await repository.create(instance);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([instance]);
  });

  it("preserves fractional simulated time", async () => {
    const instance: EnvironmentalInstance = {
      ...createInstance(),
      simulatedTimeSeconds: 12.375,
    };

    await repository.create(instance);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([instance]);
    expect(loaded[0]?.simulatedTimeSeconds).to.equal(12.375);
  });

  it("updates an existing environmental instance", async () => {
    const instance = createInstance();

    await repository.create(instance);

    const updated: EnvironmentalInstance = {
      ...instance,
      revision: 1,
      updatedAt: "2026-12-06T12:01:00.000Z",
      simulatedTimeSeconds: 123.75,
      conditions: {
        ...instance.conditions,
        weather: "rain",
        temperatureCelsius: 14,
      },
    };

    await repository.update(updated);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([updated]);
  });

  it("rejects duplicate instance IDs", async () => {
    const instance = createInstance();

    await repository.create(instance);

    await expectToReject(repository.create(instance));
  });

  it("rejects updates for nonexistent instances", async () => {
    await expectToReject(repository.update(createInstance()));
  });

  it("preserves instances after closing and reopening the database", async () => {
    const instance = createInstance();

    await repository.create(instance);
    database.close();

    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([instance]);
  });

  it("preserves nonzero simulated time after closing and reopening the database", async () => {
    const instance: EnvironmentalInstance = {
      ...createInstance(),
      simulatedTimeSeconds: 86_400.5,
    };

    await repository.create(instance);
    database.close();

    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([instance]);
    expect(loaded[0]?.simulatedTimeSeconds).to.equal(86_400.5);
  });

  it("recovers downtime across successive SQLite database reopenings", async () => {
    const environment: EnvironmentDefinition = {
      id: "ancient-woodland",
      name: "Ancient Woodland",
      description: "An environment for persistence testing.",
      schemaVersion: 1,
    };

    const start = Date.parse("2026-12-06T12:00:00.000Z");

    // First process: create and persist the instance.
    const originalManager = new InstanceManager(repository);
    originalManager.registerEnvironment(environment);
    await originalManager.initialize(start);

    await originalManager.createInstance(
      "woodland-office",
      environment.id,
      createInstance().conditions,
      start,
      { timeRate: 120 },
    );

    database.close();

    // Second process: recover the first downtime interval.
    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    const firstRestoredManager = new InstanceManager(repository);
    firstRestoredManager.registerEnvironment(environment);
    await firstRestoredManager.initialize(start + 10_000);

    const firstRestored = await firstRestoredManager.getInstance(
      "woodland-office",
      start + 10_000,
    );

    expect(firstRestored?.timeRate).to.equal(120);
    expect(firstRestored?.simulatedTimeSeconds).to.equal(1200);
    expect(firstRestored?.conditions.timeOfDayMinutes).to.equal(740);
    expect(firstRestored?.lastAdvancedAt).to.equal("2026-12-06T12:00:10.000Z");

    database.close();

    // Third process: recover only the next downtime interval.
    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    const secondRestoredManager = new InstanceManager(repository);
    secondRestoredManager.registerEnvironment(environment);
    await secondRestoredManager.initialize(start + 20_000);

    const secondRestored = await secondRestoredManager.getInstance(
      "woodland-office",
      start + 20_000,
    );

    expect(secondRestored?.timeRate).to.equal(120);
    expect(secondRestored?.simulatedTimeSeconds).to.equal(2400);
    expect(secondRestored?.conditions.timeOfDayMinutes).to.equal(760);
    expect(secondRestored?.lastAdvancedAt).to.equal("2026-12-06T12:00:20.000Z");
  });

  it("safely retries downtime recovery after a SQLite persistence failure", async () => {
    const environment: EnvironmentDefinition = {
      id: "ancient-woodland",
      name: "Ancient Woodland",
      description: "An environment for persistence testing.",
      schemaVersion: 1,
    };

    const start = Date.parse("2026-12-06T12:00:00.000Z");

    const manager = new InstanceManager(repository);
    manager.registerEnvironment(environment);
    await manager.initialize(start);

    await manager.createInstance(
      "woodland-1",
      environment.id,
      createInstance().conditions,
      start,
      { timeRate: 60 },
    );

    await manager.createInstance(
      "woodland-2",
      environment.id,
      createInstance().conditions,
      start,
      { timeRate: 60 },
    );

    // Fail the second instance's recovery update.
    database.database.exec(`
    CREATE TRIGGER fail_woodland_2_recovery
    BEFORE UPDATE ON environmental_instances
    WHEN OLD.id = 'woodland-2'
    BEGIN
      SELECT RAISE(ABORT, 'Simulated SQLite recovery failure');
    END;
  `);

    const failedManager = new InstanceManager(repository);
    failedManager.registerEnvironment(environment);

    let error: unknown;

    try {
      await failedManager.initialize(start + 10_000);
    } catch (caught) {
      error = caught;
    }

    expect(error).to.be.instanceOf(Error);
    expect((error as Error).message).to.include(
      "Simulated SQLite recovery failure",
    );

    // The first instance was recovered and persisted.
    // The second instance's failed UPDATE must leave its row unchanged.
    const afterFailure = await repository.loadAll();

    const firstAfterFailure = afterFailure.find(
      (instance) => instance.id === "woodland-1",
    );

    const secondAfterFailure = afterFailure.find(
      (instance) => instance.id === "woodland-2",
    );

    expect(firstAfterFailure?.simulatedTimeSeconds).to.equal(600);
    expect(firstAfterFailure?.conditions.timeOfDayMinutes).to.equal(730);
    expect(firstAfterFailure?.lastAdvancedAt).to.equal(
      "2026-12-06T12:00:10.000Z",
    );

    expect(secondAfterFailure?.simulatedTimeSeconds).to.equal(0);
    expect(secondAfterFailure?.conditions.timeOfDayMinutes).to.equal(720);
    expect(secondAfterFailure?.lastAdvancedAt).to.equal(
      "2026-12-06T12:00:00.000Z",
    );
    expect(secondAfterFailure?.revision).to.equal(0);

    // The failed manager must not expose partially restored state.
    let accessError: unknown;

    try {
      await failedManager.getInstance("woodland-1", start + 10_000);
    } catch (caught) {
      accessError = caught;
    }

    expect(accessError).to.be.instanceOf(Error);
    expect((accessError as Error).message).to.include(
      "must be initialized before use",
    );

    // Remove the failure and retry using the same manager.
    database.database.exec(`
    DROP TRIGGER fail_woodland_2_recovery;
  `);

    await failedManager.initialize(start + 20_000);

    const first = await failedManager.getInstance("woodland-1", start + 20_000);

    const second = await failedManager.getInstance(
      "woodland-2",
      start + 20_000,
    );

    // The first instance advances only the additional 10 seconds.
    expect(first?.simulatedTimeSeconds).to.equal(1200);
    expect(first?.conditions.timeOfDayMinutes).to.equal(740);
    expect(first?.lastAdvancedAt).to.equal("2026-12-06T12:00:20.000Z");

    // The second instance recovers the full 20 seconds.
    expect(second?.simulatedTimeSeconds).to.equal(1200);
    expect(second?.conditions.timeOfDayMinutes).to.equal(740);
    expect(second?.lastAdvancedAt).to.equal("2026-12-06T12:00:20.000Z");
  });

  it("preserves retired instance state", async () => {
    const instance: EnvironmentalInstance = {
      ...createInstance(),
      status: "retired",
      retiredAt: "2026-12-06T12:30:00.000Z",
      revision: 1,
    };

    await repository.create(instance);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([instance]);
    expect(loaded[0]?.status).to.equal("retired");
  });

  it("rejects invalid persisted environmental conditions", async () => {
    await repository.create(createInstance());

    const invalidConditions = [
      { weather: "volcanic" },
      {
        timeOfDayMinutes: 1440,
        weather: "clear",
        wind: 0.18,
        temperatureCelsius: 18,
      },
      {
        timeOfDayMinutes: 720,
        weather: "clear",
        wind: -1,
        temperatureCelsius: 18,
      },
      {
        timeOfDayMinutes: 720,
        weather: "clear",
        wind: 0.18,
        temperatureCelsius: Number.NaN,
      },
    ];

    const database = new Database(databasePath);

    try {
      const update = database.prepare(
        `UPDATE environmental_instances
        SET conditions_json = ?
        WHERE id = ?`,
      );

      for (const conditions of invalidConditions) {
        update.run(JSON.stringify(conditions), "woodland-office");

        await expectToReject(repository.loadAll());
      }
    } finally {
      database.close();
    }
  });
});
