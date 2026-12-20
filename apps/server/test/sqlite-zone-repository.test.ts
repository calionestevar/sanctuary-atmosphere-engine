import { expect } from "chai";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EnvironmentalInstance } from "@sanctuary/environment-models";
import type { Zone, ZoneAssignment } from "../src/zones/zone-models.js";
import { SqliteDatabase } from "../src/persistence/sqlite-database.js";
import { SqliteInstanceRepository } from "../src/persistence/sqlite-instance-repository.js";
import { SqliteZoneRepository } from "../src/persistence/sqlite-zone-repository.js";

describe("SqliteZoneRepository", () => {
  let temporaryDirectory: string;
  let databasePath: string;
  let database: SqliteDatabase;
  let instanceRepository: SqliteInstanceRepository;
  let repository: SqliteZoneRepository;

  const timestamp = "2026-12-09T12:00:00.000Z";

  const createZone = (id = "office"): Zone => ({
    id,
    name: id === "office" ? "Office" : `Zone ${id}`,
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 0,
  });

  const createInstance = (id: string): EnvironmentalInstance => ({
    id,
    environmentId: "ancient-woodland",
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 0,
    status: "active",
    retiredAt: null,
    simulatedAt: timestamp,
    simulatedTimeSeconds: 0,
    timeRate: 60,
    paused: false,
    lastAdvancedAt: timestamp,
    conditions: {
      timeOfDayMinutes: 720,
      weather: "clear",
      wind: 0.18,
      temperatureCelsius: 18,
    },
  });

  const createPersistentAssignment = (
    id: string,
    instanceId: string,
    zoneId = "office",
  ): ZoneAssignment => ({
    id,
    zoneId,
    instanceId,
    kind: "persistent",
    status: "active",
    activationOrder: null,
    createdAt: timestamp,
    endedAt: null,
  });

  const createTemporaryAssignment = (
    id: string,
    instanceId: string,
    zoneId = "office",
  ): Omit<ZoneAssignment, "activationOrder"> => ({
    id,
    zoneId,
    instanceId,
    kind: "temporary",
    status: "active",
    createdAt: timestamp,
    endedAt: null,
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

  async function createTestZone(): Promise<void> {
    await repository.createZone(createZone());
  }

  async function createTestInstances(): Promise<void> {
    await instanceRepository.create(createInstance("instance-a"));
    await instanceRepository.create(createInstance("instance-b"));
    await instanceRepository.create(createInstance("instance-c"));
  }

  beforeEach(() => {
    temporaryDirectory = mkdtempSync(
      join(tmpdir(), "sanctuary-sqlite-zone-test-"),
    );
    databasePath = join(temporaryDirectory, "instances.sqlite");

    database = new SqliteDatabase(databasePath);
    instanceRepository = new SqliteInstanceRepository(database.database);
    repository = new SqliteZoneRepository(database.database);
  });

  afterEach(() => {
    database.close();
    rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  describe("zones", () => {
    it("creates and loads zones", async () => {
      const office = createZone();
      const livingRoom = createZone("living-room");

      await repository.createZone(office);
      await repository.createZone(livingRoom);

      expect(await repository.loadZones()).to.deep.equal([livingRoom, office]);
    });

    it("rejects duplicate zone IDs", async () => {
      await createTestZone();

      await expectToReject(repository.createZone(createZone()));
    });

    it("rejects invalid zone records", async () => {
      const invalidZone = {
        ...createZone(),
        name: " ",
      };

      await expectToReject(repository.createZone(invalidZone));
    });
  });

  describe("persistent assignments", () => {
    beforeEach(async () => {
      await createTestZone();
      await createTestInstances();
    });

    it("creates a persistent assignment", async () => {
      const assignment = createPersistentAssignment(
        "assignment-a",
        "instance-a",
      );

      await repository.setPersistentAssignment("office", assignment, timestamp);

      expect(await repository.loadAssignments()).to.deep.equal([assignment]);
    });

    it("replaces an assignment while preserving its history", async () => {
      const first = createPersistentAssignment("assignment-a", "instance-a");
      const second = createPersistentAssignment("assignment-b", "instance-b");

      await repository.setPersistentAssignment("office", first, timestamp);

      await repository.setPersistentAssignment(
        "office",
        second,
        "2026-12-09T12:05:00.000Z",
      );

      const assignments = await repository.loadAssignments();

      expect(assignments).to.have.length(2);
      expect(assignments).to.deep.include({
        ...first,
        status: "ended",
        endedAt: "2026-12-09T12:05:00.000Z",
      });
      expect(assignments).to.deep.include(second);
    });

    it("clears a persistent assignment without deleting its history", async () => {
      const assignment = createPersistentAssignment(
        "assignment-a",
        "instance-a",
      );

      await repository.setPersistentAssignment("office", assignment, timestamp);

      await repository.setPersistentAssignment(
        "office",
        null,
        "2026-12-09T12:10:00.000Z",
      );

      expect(await repository.loadAssignments()).to.deep.equal([
        {
          ...assignment,
          status: "ended",
          endedAt: "2026-12-09T12:10:00.000Z",
        },
      ]);
    });

    it("rolls back the previous assignment if replacement insertion fails", async () => {
      const original = createPersistentAssignment("assignment-a", "instance-a");

      await repository.setPersistentAssignment("office", original, timestamp);

      // Reusing the existing ID causes the replacement INSERT to fail.
      const invalidReplacement = createPersistentAssignment(
        "assignment-a",
        "instance-b",
      );

      await expectToReject(
        repository.setPersistentAssignment(
          "office",
          invalidReplacement,
          "2026-12-09T12:05:00.000Z",
        ),
      );

      expect(await repository.loadAssignments()).to.deep.equal([original]);
    });

    it("rejects assignments referencing nonexistent instances", async () => {
      const assignment = createPersistentAssignment(
        "assignment-a",
        "missing-instance",
      );

      await expectToReject(
        repository.setPersistentAssignment("office", assignment, timestamp),
      );
    });
  });

  describe("temporary assignments", () => {
    beforeEach(async () => {
      await createTestZone();
      await createTestInstances();
    });

    it("allocates increasing activation orders", async () => {
      const first = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-a", "instance-a"),
      );

      const second = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-b", "instance-b"),
      );

      const third = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-c", "instance-c"),
      );

      expect(first.activationOrder).to.equal(1);
      expect(second.activationOrder).to.equal(2);
      expect(third.activationOrder).to.equal(3);
    });

    it("continues activation order after an earlier assignment ends", async () => {
      const first = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-a", "instance-a"),
      );

      await repository.endTemporaryAssignment(
        "office",
        first.id,
        "2026-12-09T12:05:00.000Z",
      );

      const second = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-b", "instance-b"),
      );

      expect(second.activationOrder).to.equal(2);
    });

    it("preserves ended temporary assignment history", async () => {
      const assignment = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-a", "instance-a"),
      );

      await repository.endTemporaryAssignment(
        "office",
        assignment.id,
        "2026-12-09T12:05:00.000Z",
      );

      expect(await repository.loadAssignments()).to.deep.equal([
        {
          ...assignment,
          status: "ended",
          endedAt: "2026-12-09T12:05:00.000Z",
        },
      ]);
    });

    it("rejects ending an assignment from another zone", async () => {
      await repository.createZone(createZone("living-room"));

      const assignment = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-a", "instance-a"),
      );

      await expectToReject(
        repository.endTemporaryAssignment(
          "living-room",
          assignment.id,
          "2026-12-09T12:05:00.000Z",
        ),
      );
    });

    it("rejects ending an assignment more than once", async () => {
      const assignment = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-a", "instance-a"),
      );

      await repository.endTemporaryAssignment(
        "office",
        assignment.id,
        "2026-12-09T12:05:00.000Z",
      );

      await expectToReject(
        repository.endTemporaryAssignment(
          "office",
          assignment.id,
          "2026-12-09T12:10:00.000Z",
        ),
      );
    });

    it("rejects ending a persistent assignment through the temporary operation", async () => {
      const assignment = createPersistentAssignment(
        "persistent-a",
        "instance-a",
      );

      await repository.setPersistentAssignment("office", assignment, timestamp);

      await expectToReject(
        repository.endTemporaryAssignment(
          "office",
          assignment.id,
          "2026-12-09T12:05:00.000Z",
        ),
      );
    });

    it("allocates activation orders independently for each zone", async () => {
      await repository.createZone(createZone("living-room"));

      const officeAssignment = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("office-temporary", "instance-a"),
      );

      const livingRoomAssignment = await repository.activateTemporaryAssignment(
        createTemporaryAssignment(
          "living-room-temporary",
          "instance-b",
          "living-room",
        ),
      );

      expect(officeAssignment.activationOrder).to.equal(1);
      expect(livingRoomAssignment.activationOrder).to.equal(1);
    });
  });

  describe("database constraints", () => {
    beforeEach(async () => {
      await createTestZone();
      await createTestInstances();
    });

    it("prevents multiple active persistent assignments for one zone", async () => {
      const first = createPersistentAssignment("assignment-a", "instance-a");
      const second = createPersistentAssignment("assignment-b", "instance-b");

      await repository.setPersistentAssignment("office", first, timestamp);

      const insert = database.database.prepare(
        `INSERT INTO zone_assignments (
          id,
          zone_id,
          instance_id,
          kind,
          status,
          activation_order,
          created_at,
          ended_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      );

      expect(() =>
        insert.run(
          second.id,
          second.zoneId,
          second.instanceId,
          second.kind,
          second.status,
          second.activationOrder,
          second.createdAt,
          second.endedAt,
        ),
      ).to.throw();
    });

    it("prevents duplicate temporary activation orders", async () => {
      const first = await repository.activateTemporaryAssignment(
        createTemporaryAssignment("temporary-a", "instance-a"),
      );

      const insert = database.database.prepare(
        `INSERT INTO zone_assignments (
          id,
          zone_id,
          instance_id,
          kind,
          status,
          activation_order,
          created_at,
          ended_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      );

      expect(() =>
        insert.run(
          "temporary-b",
          "office",
          "instance-b",
          "temporary",
          "active",
          first.activationOrder,
          timestamp,
          null,
        ),
      ).to.throw();
    });
  });

  it("preserves zones and assignment history after reopening the database", async () => {
    await createTestZone();
    await createTestInstances();

    const persistent = createPersistentAssignment("persistent-a", "instance-a");

    await repository.setPersistentAssignment("office", persistent, timestamp);

    const temporary = await repository.activateTemporaryAssignment(
      createTemporaryAssignment("temporary-a", "instance-b"),
    );

    await repository.endTemporaryAssignment(
      "office",
      temporary.id,
      "2026-12-09T12:05:00.000Z",
    );

    database.close();

    database = new SqliteDatabase(databasePath);
    instanceRepository = new SqliteInstanceRepository(database.database);
    repository = new SqliteZoneRepository(database.database);

    expect(await repository.loadZones()).to.deep.equal([createZone()]);

    expect(await repository.loadAssignments()).to.deep.equal([
      persistent,
      {
        ...temporary,
        status: "ended",
        endedAt: "2026-12-09T12:05:00.000Z",
      },
    ]);

    const next = await repository.activateTemporaryAssignment(
      createTemporaryAssignment("temporary-b", "instance-c"),
    );

    expect(next.activationOrder).to.equal(2);
  });
});
