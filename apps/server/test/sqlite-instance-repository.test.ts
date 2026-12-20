import { expect } from "chai";
import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EnvironmentalInstance } from "@sanctuary/environment-models";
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
        1, 2,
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

  it("creates and loads an environmental instance", async () => {
    const instance = createInstance();

    await repository.create(instance);

    const loaded = await repository.loadAll();

    expect(loaded).to.deep.equal([instance]);
  });

  it("updates an existing environmental instance", async () => {
    const instance = createInstance();

    await repository.create(instance);

    const updated: EnvironmentalInstance = {
      ...instance,
      revision: 1,
      updatedAt: "2026-12-06T12:01:00.000Z",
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
