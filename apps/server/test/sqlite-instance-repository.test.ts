import { expect } from "chai";
import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { InstanceManager } from "@sanctuary/instance-manager";
import type {
  EnvironmentDefinition,
  EnvironmentalInstance,
  EnvironmentalInstanceSnapshot,
  HistoricalRecordInput,
  SimulationDecisionPayload,
} from "@sanctuary/environment-models";
import {
  HistoricalRecordConflictError,
  InvalidHistoricalRecordError,
  InvalidHistoryCommitError,
  SnapshotConflictError,
} from "@sanctuary/instance-manager";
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

  const createUpdatedInstance = (
    overrides: Partial<EnvironmentalInstance> = {},
  ): EnvironmentalInstance => ({
    ...createInstance(),
    revision: 1,
    updatedAt: "2026-12-06T12:05:00.000Z",
    simulatedAt: "2026-12-06T12:05:00.000Z",
    simulatedTimeSeconds: 180,
    conditions: {
      ...createInstance().conditions,
      temperatureCelsius: 24.5,
    },
    ...overrides,
  });

  const createHistoricalRecord = (
    overrides: {
      id?: string;
      simulatedTimeSeconds?: number;
      payload?: SimulationDecisionPayload;
    } = {},
  ): HistoricalRecordInput => ({
    id: overrides.id ?? "record-001",
    instanceId: "woodland-office",
    simulatedTimeSeconds: overrides.simulatedTimeSeconds ?? 120,
    recordedAt: "2026-12-06T12:02:00.000Z",
    type: "simulation-decision",
    payload: overrides.payload ?? {
      processId: "weather-system",
      outcome: "accepted",
      decision: "Apply observed rainfall.",
      details: {
        precipitationMillimeters: 4.5,
      },
    },
  });

  const createSnapshot = (
    overrides: {
      id?: string;
      simulatedTimeSeconds?: number;
      historySequence?: number;
      capturedAt?: string;
      state?: EnvironmentalInstanceSnapshot["state"];
    } = {},
  ): EnvironmentalInstanceSnapshot => {
    const simulatedTimeSeconds =
      overrides.simulatedTimeSeconds ??
      overrides.state?.simulatedTimeSeconds ??
      120;

    return {
      id: overrides.id ?? "snapshot-001",
      instanceId: "woodland-office",
      simulatedTimeSeconds,
      historySequence: overrides.historySequence ?? 0,
      capturedAt: overrides.capturedAt ?? "2026-12-06T12:03:00.000Z",
      state: structuredClone(
        overrides.state ?? {
          ...createInstance(),
          simulatedTimeSeconds,
        },
      ),
    };
  };

  async function expectToReject(operation: Promise<unknown>): Promise<void> {
    let rejected = false;

    try {
      await operation;
    } catch {
      rejected = true;
    }

    expect(rejected).to.equal(true);
  }

  async function expectToRejectWith<T extends Error>(
    operation: Promise<unknown>,
    errorType: new (...args: never[]) => T,
    context: string,
  ): Promise<T> {
    let caught: unknown;

    try {
      await operation;
    } catch (error) {
      caught = error;
    }

    if (caught === undefined) {
      expect.fail(
        `${context}: expected ${errorType.name}, but the operation resolved.`,
      );
    }

    const actualDescription =
      caught instanceof Error
        ? `${caught.name}: ${caught.message}`
        : String(caught);

    expect(
      caught,
      `${context}: expected ${errorType.name}, received ${actualDescription}`,
    ).to.be.instanceOf(errorType);

    return caught as T;
  }

  async function seedInstance(): Promise<EnvironmentalInstance> {
    const instance = createInstance();

    await repository.create(instance);

    return instance;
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
          WHERE type = 'table' AND name IN (?, ?, ?, ?, ?, ?)`,
        )
        .all(
          "environmental_instances",
          "zones",
          "zone_assignments",
          "instance_history_counters",
          "historical_records",
          "instance_snapshots",
        ) as Array<{ name: string }>;

      expect(migrations.map((migration) => migration.version)).to.deep.equal([
        1, 2, 3, 4,
      ]);

      expect(tables.map((table) => table.name).sort()).to.deep.equal([
        "environmental_instances",
        "historical_records",
        "instance_history_counters",
        "instance_snapshots",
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
      1, 2, 3, 4,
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

  it("migrates an existing version-3 database without losing instance data", async () => {
    const original = createInstance();

    await repository.create(original);

    // Reconstruct the version-3 schema while preserving its existing data.
    database.database.exec(`
    DROP TABLE instance_snapshots;
    DROP TABLE historical_records;
    DROP TABLE instance_history_counters;

    DELETE FROM schema_migrations
    WHERE version = 4;
  `);

    database.close();

    // Opening the database must apply migration 4.
    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    expect(await repository.loadAll()).to.deep.equal([original]);

    const migrations = database.database
      .prepare(
        `SELECT version
       FROM schema_migrations
       ORDER BY version`,
      )
      .all() as Array<{ version: number }>;

    expect(migrations.map((migration) => migration.version)).to.deep.equal([
      1, 2, 3, 4,
    ]);

    const historyTables = database.database
      .prepare(
        `SELECT name
       FROM sqlite_master
       WHERE type = 'table'
       AND name IN (
         'instance_history_counters',
         'historical_records',
         'instance_snapshots'
       )
       ORDER BY name`,
      )
      .all() as Array<{ name: string }>;

    expect(historyTables.map((table) => table.name)).to.deep.equal([
      "historical_records",
      "instance_history_counters",
      "instance_snapshots",
    ]);

    // Confirm that the newly migrated history schema is operational.
    const committed = await repository.appendHistoricalRecord(
      createHistoricalRecord(),
    );

    expect(committed.sequence).to.equal(1);
  });

  it("creates history tables with the required keys and constraints", () => {
    const tables = database.database
      .prepare(
        `SELECT name FROM sqlite_master
        WHERE type = 'table'
        AND name IN (
          'instance_history_counters',
          'historical_records',
          'instance_snapshots'
        )
        ORDER BY name`,
      )
      .all() as Array<{ name: string }>;

    expect(tables.map((table) => table.name)).to.deep.equal([
      "historical_records",
      "instance_history_counters",
      "instance_snapshots",
    ]);

    const historyIndexes = database.database
      .prepare(
        `SELECT name FROM sqlite_master
        WHERE type = 'index'
        AND name IN (
          'idx_historical_records_timeline',
          'idx_instance_snapshots_history_sequence'
        )
        ORDER BY name`,
      )
      .all() as Array<{ name: string }>;

    expect(historyIndexes.map((index) => index.name)).to.deep.equal([
      "idx_historical_records_timeline",
      "idx_instance_snapshots_history_sequence",
    ]);

    const foreignKeys = database.database
      .prepare("PRAGMA foreign_key_list(historical_records)")
      .all() as Array<{
      table: string;
      from: string;
      to: string;
      on_delete: string;
    }>;

    expect(
      foreignKeys.some(
        (foreignKey) =>
          foreignKey.table === "environmental_instances" &&
          foreignKey.from === "instance_id" &&
          foreignKey.to === "id" &&
          foreignKey.on_delete === "RESTRICT",
      ),
    ).to.equal(true);
  });

  it("prevents direct SQL updates to committed historical records", async () => {
    await seedInstance();

    const committed = await repository.appendHistoricalRecord(
      createHistoricalRecord(),
    );

    const originalRow = database.database
      .prepare(
        `SELECT *
         FROM historical_records
         WHERE instance_id = ? AND id = ?`,
      )
      .get(committed.instanceId, committed.id);

    expect(() => {
      database.database
        .prepare(
          `UPDATE historical_records
           SET simulated_time_seconds = ?
           WHERE instance_id = ? AND id = ?`,
        )
        .run(999, committed.instanceId, committed.id);
    }).to.throw("Historical records are immutable.");

    const persistedRow = database.database
      .prepare(
        `SELECT *
         FROM historical_records
         WHERE instance_id = ? AND id = ?`,
      )
      .get(committed.instanceId, committed.id);

    expect(persistedRow).to.deep.equal(originalRow);
  });

  it("prevents direct SQL deletion of committed historical records", async () => {
    await seedInstance();

    const committed = await repository.appendHistoricalRecord(
      createHistoricalRecord(),
    );

    expect(() => {
      database.database
        .prepare(
          `DELETE FROM historical_records
           WHERE instance_id = ? AND id = ?`,
        )
        .run(committed.instanceId, committed.id);
    }).to.throw("Historical records are immutable.");

    const persistedRow = database.database
      .prepare(
        `SELECT *
         FROM historical_records
         WHERE instance_id = ? AND id = ?`,
      )
      .get(committed.instanceId, committed.id);

    expect(persistedRow).not.to.equal(undefined);
    expect(persistedRow).to.have.property("id", committed.id);
    expect(persistedRow).to.have.property("sequence", committed.sequence);
  });

  it("assigns monotonically increasing sequences to historical records", async () => {
    await repository.create(createInstance());

    const first = await repository.appendHistoricalRecord(
      createHistoricalRecord(),
    );

    const second = await repository.appendHistoricalRecord(
      createHistoricalRecord({
        id: "record-002",
        simulatedTimeSeconds: 120,
      }),
    );

    const third = await repository.appendHistoricalRecord(
      createHistoricalRecord({
        id: "record-003",
        simulatedTimeSeconds: 90,
      }),
    );

    expect(first.sequence).to.equal(1);
    expect(second.sequence).to.equal(2);
    expect(third.sequence).to.equal(3);

    expect(first.simulatedTimeSeconds).to.equal(120);
    expect(second.simulatedTimeSeconds).to.equal(120);
    expect(third.simulatedTimeSeconds).to.equal(90);
  });

  it("returns the original committed record for an identical retry", async () => {
    await repository.create(createInstance());

    const input = createHistoricalRecord();

    const original = await repository.appendHistoricalRecord(input);
    const retried = await repository.appendHistoricalRecord(input);

    expect(retried).to.deep.equal(original);
    expect(retried.sequence).to.equal(1);

    const counter = database.database
      .prepare(
        `SELECT last_sequence
         FROM instance_history_counters
         WHERE instance_id = ?`,
      )
      .get("woodland-office") as { last_sequence: number };

    expect(counter.last_sequence).to.equal(1);
  });

  it("rejects conflicting historical record ID reuse without consuming a sequence", async () => {
    await repository.create(createInstance());

    await repository.appendHistoricalRecord(createHistoricalRecord());

    await expectToReject(
      repository.appendHistoricalRecord(
        createHistoricalRecord({
          payload: {
            processId: "weather-system",
            outcome: "rejected",
            decision: "Reject observed rainfall.",
            details: {
              precipitationMillimeters: 4.5,
            },
          },
        }),
      ),
    );

    const next = await repository.appendHistoricalRecord(
      createHistoricalRecord({
        id: "record-002",
      }),
    );

    expect(next.sequence).to.equal(2);
  });

  it("preserves historical records and sequence counters after reopening the database", async () => {
    await repository.create(createInstance());

    const first = await repository.appendHistoricalRecord(
      createHistoricalRecord(),
    );

    const second = await repository.appendHistoricalRecord(
      createHistoricalRecord({
        id: "record-002",
      }),
    );

    database.close();

    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    const third = await repository.appendHistoricalRecord(
      createHistoricalRecord({
        id: "record-003",
      }),
    );

    expect(first.sequence).to.equal(1);
    expect(second.sequence).to.equal(2);
    expect(third.sequence).to.equal(3);

    const counter = database.database
      .prepare(
        `SELECT last_sequence
         FROM instance_history_counters
         WHERE instance_id = ?`,
      )
      .get("woodland-office") as { last_sequence: number };

    expect(counter.last_sequence).to.equal(3);
  });

  it("preserves historical record idempotency after reopening the database", async () => {
    await repository.create(createInstance());

    const input = createHistoricalRecord();
    const original = await repository.appendHistoricalRecord(input);

    database.close();

    database = new SqliteDatabase(databasePath);
    repository = new SqliteInstanceRepository(database.database);

    const retried = await repository.appendHistoricalRecord(input);

    expect(retried).to.deep.equal(original);
    expect(retried.sequence).to.equal(1);

    const rows = database.database
      .prepare(
        `SELECT id, sequence
       FROM historical_records
       WHERE instance_id = ?`,
      )
      .all("woodland-office");

    expect(rows).to.deep.equal([{ id: "record-001", sequence: 1 }]);

    const counter = database.database
      .prepare(
        `SELECT last_sequence
       FROM instance_history_counters
       WHERE instance_id = ?`,
      )
      .get("woodland-office");

    expect(counter).to.deep.equal({ last_sequence: 1 });
  });

  it("does not consume a sequence when historical record insertion fails", async () => {
    await repository.create(createInstance());

    database.database.exec(`
      CREATE TRIGGER fail_historical_record_insert
      BEFORE INSERT ON historical_records
      WHEN NEW.id = 'record-fails'
      BEGIN
        SELECT RAISE(ABORT, 'Simulated historical record insertion failure');
      END;
    `);

    await expectToReject(
      repository.appendHistoricalRecord(
        createHistoricalRecord({ id: "record-fails" }),
      ),
    );

    const counterAfterFailure = database.database
      .prepare(
        `SELECT last_sequence
         FROM instance_history_counters
         WHERE instance_id = ?`,
      )
      .get("woodland-office");

    // The counter row itself must have rolled back.
    expect(counterAfterFailure).to.equal(undefined);

    database.database.exec(`
      DROP TRIGGER fail_historical_record_insert;
    `);

    const successful = await repository.appendHistoricalRecord(
      createHistoricalRecord({
        id: "record-002",
      }),
    );

    expect(successful.sequence).to.equal(1);
  });

  it("persists a snapshot at history sequence zero", async () => {
    await seedInstance();
    const snapshot = createSnapshot();

    const saved = await repository.saveSnapshot(snapshot);

    expect(saved).to.deep.equal(snapshot);

    const rows = database.database
      .prepare(
        `SELECT id, instance_id, history_sequence
       FROM instance_snapshots`,
      )
      .all();

    expect(rows).to.deep.equal([
      {
        id: "snapshot-001",
        instance_id: "woodland-office",
        history_sequence: 0,
      },
    ]);
  });

  it("accepts a snapshot at an earlier committed history boundary", async () => {
    await seedInstance();
    await repository.appendHistoricalRecord(
      createHistoricalRecord({ id: "record-001" }),
    );

    await repository.appendHistoricalRecord(
      createHistoricalRecord({ id: "record-002" }),
    );

    const snapshot = createSnapshot({ historySequence: 1 });

    const saved = await repository.saveSnapshot(snapshot);

    expect(saved).to.deep.equal(snapshot);
  });

  it("rejects a snapshot beyond the committed history boundary", async () => {
    await seedInstance();
    const snapshot = createSnapshot({ historySequence: 1 });

    await expectToRejectWith(
      repository.saveSnapshot(snapshot),
      InvalidHistoryCommitError,
      "rejecting a snapshot beyond the committed history boundary",
    );

    const rows = database.database
      .prepare("SELECT id FROM instance_snapshots")
      .all();

    expect(rows).to.have.length(0);
  });

  it("returns the original snapshot for an identical retry", async () => {
    await seedInstance();
    const snapshot = createSnapshot();

    const first = await repository.saveSnapshot(snapshot);
    const second = await repository.saveSnapshot(snapshot);

    expect(second).to.deep.equal(first);

    const rows = database.database
      .prepare("SELECT id FROM instance_snapshots")
      .all();

    expect(rows).to.have.length(1);
  });

  it("rejects conflicting snapshot ID reuse", async () => {
    await seedInstance();
    await repository.saveSnapshot(createSnapshot());

    const conflicting = createSnapshot({
      simulatedTimeSeconds: 180,
    });

    await expectToRejectWith(
      repository.saveSnapshot(conflicting),
      SnapshotConflictError,
      "rejecting conflicting snapshot ID reuse",
    );

    const rows = database.database
      .prepare(
        `SELECT id, simulated_time_seconds
       FROM instance_snapshots`,
      )
      .all();

    expect(rows).to.deep.equal([
      {
        id: "snapshot-001",
        simulated_time_seconds: 120,
      },
    ]);
  });

  it("returns defensive copies of persisted snapshots", async () => {
    await seedInstance();
    const snapshot = createSnapshot();

    const saved = await repository.saveSnapshot(snapshot);

    (saved.state as EnvironmentalInstance).conditions.temperatureCelsius = 999;

    const loaded = await repository.saveSnapshot(snapshot);

    expect(loaded.state).to.deep.equal(snapshot.state);
    expect(loaded.state).not.to.equal(snapshot.state);
  });

  it("atomically updates an instance and appends multiple historical records", async () => {
    const original = createInstance();
    await repository.create(original);

    const updated = createUpdatedInstance();

    const records = [
      createHistoricalRecord({
        id: "record-001",
        simulatedTimeSeconds: 150,
      }),
      createHistoricalRecord({
        id: "record-002",
        simulatedTimeSeconds: 180,
      }),
    ];

    const committed = await repository.updateWithHistory(updated, records);

    expect(committed.map((record) => record.sequence)).to.deep.equal([1, 2]);

    expect(await repository.loadAll()).to.deep.equal([updated]);

    const persistedRecords = database.database
      .prepare(
        `SELECT id, sequence
       FROM historical_records
       WHERE instance_id = ?
       ORDER BY sequence`,
      )
      .all("woodland-office");

    expect(persistedRecords).to.deep.equal([
      { id: "record-001", sequence: 1 },
      { id: "record-002", sequence: 2 },
    ]);

    const counter = database.database
      .prepare(
        `SELECT last_sequence
       FROM instance_history_counters
       WHERE instance_id = ?`,
      )
      .get("woodland-office");

    expect(counter).to.deep.equal({ last_sequence: 2 });
  });

  it("rejects an atomic update without historical records", async () => {
    const original = createInstance();
    await repository.create(original);

    const updated = createUpdatedInstance();

    await expectToRejectWith(
      repository.updateWithHistory(updated, []),
      InvalidHistoryCommitError,
      "rejecting an atomic update without historical records",
    );

    expect(await repository.loadAll()).to.deep.equal([original]);

    const records = database.database
      .prepare("SELECT id FROM historical_records")
      .all();

    expect(records).to.have.length(0);
  });

  it("rejects atomic updates containing records for another instance", async () => {
    const original = createInstance();
    await repository.create(original);

    const updated = createUpdatedInstance();

    const foreignRecord: HistoricalRecordInput = {
      ...createHistoricalRecord({ id: "record-001" }),
      instanceId: "another-instance",
    };

    await expectToRejectWith(
      repository.updateWithHistory(updated, [foreignRecord]),
      InvalidHistoryCommitError,
      "rejecting atomic updates containing records for another instance",
    );

    expect(await repository.loadAll()).to.deep.equal([original]);

    const records = database.database
      .prepare("SELECT id FROM historical_records")
      .all();

    expect(records).to.have.length(0);
  });

  it("rolls back the instance update and earlier inserts when a later record conflicts", async () => {
    const original = createInstance();
    await repository.create(original);

    await repository.appendHistoricalRecord(
      createHistoricalRecord({ id: "record-002" }),
    );

    const updated = createUpdatedInstance();

    const records = [
      createHistoricalRecord({ id: "record-001" }),
      createHistoricalRecord({
        id: "record-002",
        payload: {
          processId: "weather-system",
          outcome: "rejected",
          decision: "Reject conflicting record.",
          details: {
            precipitationMillimeters: 0,
          },
        },
      }),
    ];

    await expectToRejectWith(
      repository.updateWithHistory(updated, records),
      HistoricalRecordConflictError,
      "rejecting a conflicting historical record",
    );

    expect(await repository.loadAll()).to.deep.equal([original]);

    const persistedRecords = database.database
      .prepare(
        `SELECT id, sequence
       FROM historical_records
       WHERE instance_id = ?
       ORDER BY sequence`,
      )
      .all("woodland-office");

    expect(persistedRecords).to.deep.equal([{ id: "record-002", sequence: 1 }]);

    const counter = database.database
      .prepare(
        `SELECT last_sequence
       FROM instance_history_counters
       WHERE instance_id = ?`,
      )
      .get("woodland-office");

    expect(counter).to.deep.equal({ last_sequence: 1 });
  });

  it("does not append history when the authoritative instance update fails", async () => {
    const original = createInstance();
    await repository.create(original);

    database.database.exec(`
    CREATE TRIGGER reject_instance_update
    BEFORE UPDATE ON environmental_instances
    BEGIN
      SELECT RAISE(ABORT, 'forced instance update failure');
    END;
  `);

    const updated = createUpdatedInstance();

    await expectToReject(
      repository.updateWithHistory(updated, [
        createHistoricalRecord({ id: "record-001" }),
      ]),
    );

    expect(await repository.loadAll()).to.deep.equal([original]);

    const records = database.database
      .prepare("SELECT id FROM historical_records")
      .all();

    expect(records).to.have.length(0);

    const counters = database.database
      .prepare("SELECT instance_id FROM instance_history_counters")
      .all();

    expect(counters).to.have.length(0);
  });

  it("returns original historical records without allocating sequences on an identical atomic retry", async () => {
    const original = createInstance();
    await repository.create(original);

    const updated = createUpdatedInstance();

    const records = [
      createHistoricalRecord({ id: "record-001" }),
      createHistoricalRecord({ id: "record-002" }),
    ];

    const first = await repository.updateWithHistory(updated, records);
    const second = await repository.updateWithHistory(updated, records);

    expect(second).to.deep.equal(first);

    expect(first.map((record) => record.sequence)).to.deep.equal([1, 2]);

    const counter = database.database
      .prepare(
        `SELECT last_sequence
       FROM instance_history_counters
       WHERE instance_id = ?`,
      )
      .get("woodland-office");

    expect(counter).to.deep.equal({ last_sequence: 2 });

    const persistedRecords = database.database
      .prepare("SELECT id FROM historical_records")
      .all();

    expect(persistedRecords).to.have.length(2);
  });

  it("rejects an update with a sparse array of historical records", async () => {
    const original = createInstance();
    await repository.create(original);

    const updated = createUpdatedInstance();
    const records = new Array<HistoricalRecordInput>(1);

    await expectToRejectWith(
      repository.updateWithHistory(updated, records),
      InvalidHistoricalRecordError,
      "rejecting an update with a sparse array of historical records",
    );

    expect(await repository.loadAll()).to.deep.equal([original]);

    const historyRecords = database.database
      .prepare("SELECT id FROM historical_records")
      .all();

    expect(historyRecords).to.have.length(0);

    const counters = database.database
      .prepare("SELECT instance_id FROM instance_history_counters")
      .all();

    expect(counters).to.have.length(0);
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

  it("rejects invalid environmental instances during creation", async () => {
    const invalid = {
      ...createInstance(),
      revision: -1,
    };

    await expectToReject(repository.create(invalid));

    expect(await repository.loadAll()).to.deep.equal([]);
  });

  it("rejects invalid environmental instance updates without changing stored state", async () => {
    const original = createInstance();
    await repository.create(original);

    const invalid = {
      ...original,
      revision: -1,
    };

    await expectToReject(repository.update(invalid));

    expect(await repository.loadAll()).to.deep.equal([original]);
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
