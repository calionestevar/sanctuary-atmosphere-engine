import { expect } from "chai";

import {
  InMemoryInstanceRepository,
  InstanceManager,
} from "@sanctuary/instance-manager";

import type {
  EnvironmentalConditions,
  EnvironmentDefinition,
} from "@sanctuary/environment-models";

import { ZoneManager } from "../src/zones/zone-manager.js";
import type { Zone, ZoneAssignment } from "../src/zones/zone-models.js";
import type { ZoneRepository } from "../src/zones/zone-repository.js";

const environment: EnvironmentDefinition = {
  id: "test-woodland",
  name: "Test Woodland",
  description: "An environment for automated tests.",
  schemaVersion: 1,
};

const initialConditions: EnvironmentalConditions = {
  timeOfDayMinutes: 600,
  weather: "clear",
  wind: 5,
  temperatureCelsius: 20,
};

const start = Date.now();

class InMemoryZoneRepository implements ZoneRepository {
  private readonly zones = new Map<string, Zone>();
  private readonly assignments = new Map<string, ZoneAssignment>();

  failNextPersistentUpdate = false;
  failNextTemporaryActivation = false;

  async loadZones(): Promise<Zone[]> {
    return [...this.zones.values()].map((zone) => structuredClone(zone));
  }

  async loadAssignments(): Promise<ZoneAssignment[]> {
    return [...this.assignments.values()].map((assignment) =>
      structuredClone(assignment),
    );
  }

  async createZone(zone: Zone): Promise<void> {
    if (this.zones.has(zone.id)) {
      throw new Error(`Zone already exists: ${zone.id}`);
    }

    this.zones.set(zone.id, structuredClone(zone));
  }

  async setPersistentAssignment(
    zoneId: string,
    assignment: ZoneAssignment | null,
    changedAt: string,
  ): Promise<void> {
    if (this.failNextPersistentUpdate) {
      this.failNextPersistentUpdate = false;
      throw new Error("Simulated persistent assignment failure.");
    }

    for (const [id, existing] of this.assignments) {
      if (
        existing.zoneId === zoneId &&
        existing.kind === "persistent" &&
        existing.status === "active"
      ) {
        this.assignments.set(id, {
          ...existing,
          status: "ended",
          endedAt: changedAt,
        });
      }
    }

    if (assignment) {
      if (this.assignments.has(assignment.id)) {
        throw new Error(`Assignment already exists: ${assignment.id}`);
      }

      this.assignments.set(assignment.id, structuredClone(assignment));
    }
  }

  async activateTemporaryAssignment(
    assignment: Omit<ZoneAssignment, "activationOrder">,
  ): Promise<ZoneAssignment> {
    if (this.failNextTemporaryActivation) {
      this.failNextTemporaryActivation = false;
      throw new Error("Simulated temporary assignment failure.");
    }

    if (this.assignments.has(assignment.id)) {
      throw new Error(`Assignment already exists: ${assignment.id}`);
    }

    const previousOrders = [...this.assignments.values()]
      .filter(
        (existing) =>
          existing.zoneId === assignment.zoneId &&
          existing.kind === "temporary",
      )
      .map((existing) => existing.activationOrder ?? 0);

    const activationOrder = Math.max(0, ...previousOrders) + 1;

    const persisted: ZoneAssignment = {
      ...assignment,
      activationOrder,
    };

    this.assignments.set(persisted.id, structuredClone(persisted));

    return structuredClone(persisted);
  }

  async endTemporaryAssignment(
    zoneId: string,
    assignmentId: string,
    endedAt: string,
  ): Promise<void> {
    const assignment = this.assignments.get(assignmentId);

    if (
      !assignment ||
      assignment.zoneId !== zoneId ||
      assignment.kind !== "temporary" ||
      assignment.status !== "active"
    ) {
      throw new Error(`Active temporary assignment not found: ${assignmentId}`);
    }

    this.assignments.set(assignmentId, {
      ...assignment,
      status: "ended",
      endedAt,
    });
  }
}

async function createTestManagers() {
  const instanceRepository = new InMemoryInstanceRepository();
  const instanceManager = new InstanceManager(instanceRepository);

  instanceManager.registerEnvironment(environment);
  await instanceManager.initialize(start);

  await instanceManager.createInstance(
    "instance-a",
    environment.id,
    initialConditions,
    start,
  );

  await instanceManager.createInstance(
    "instance-b",
    environment.id,
    initialConditions,
    start,
  );

  await instanceManager.createInstance(
    "instance-c",
    environment.id,
    initialConditions,
    start,
  );

  const zoneRepository = new InMemoryZoneRepository();
  const zoneManager = new ZoneManager(zoneRepository, instanceManager);

  await zoneManager.initialize();

  return {
    instanceManager,
    zoneManager,
    zoneRepository,
  };
}

describe("ZoneManager", () => {
  describe("initialization", () => {
    it("requires initialization before operations", async () => {
      const manager = new ZoneManager(
        new InMemoryZoneRepository(),
        new InstanceManager(new InMemoryInstanceRepository()),
      );

      let error: unknown;

      try {
        await manager.listZones();
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.include(
        "must be initialized before use",
      );
    });

    it("rejects repeated initialization", async () => {
      const { zoneManager } = await createTestManagers();

      let error: unknown;

      try {
        await zoneManager.initialize();
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "ZoneManager has already been initialized.",
      );
    });

    it("can retry initialization after a repository failure", async () => {
      class FailingZoneRepository extends InMemoryZoneRepository {
        failLoad = true;

        override async loadAssignments(): Promise<ZoneAssignment[]> {
          if (this.failLoad) {
            throw new Error("Simulated load failure.");
          }

          return super.loadAssignments();
        }
      }

      const repository = new FailingZoneRepository();
      const instanceManager = new InstanceManager(
        new InMemoryInstanceRepository(),
      );

      instanceManager.registerEnvironment(environment);
      await instanceManager.initialize(start);

      const manager = new ZoneManager(repository, instanceManager);

      let error: unknown;

      try {
        await manager.initialize();
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);

      repository.failLoad = false;

      await manager.initialize();

      const zones = await manager.listZones();

      expect(zones).to.deep.equal([]);
    });
  });

  describe("zone management", () => {
    it("creates and retrieves a zone", async () => {
      const { zoneManager } = await createTestManagers();

      const created = await zoneManager.createZone(
        "office",
        "Woodland Office",
        start,
      );

      const retrieved = await zoneManager.getZone("office");

      expect(retrieved).to.deep.equal(created);
      expect(created.id).to.equal("office");
      expect(created.name).to.equal("Woodland Office");
      expect(created.revision).to.equal(0);
    });

    it("rejects duplicate zone IDs", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Woodland Office", start);

      let error: unknown;

      try {
        await zoneManager.createZone("office", "Another Office", start);
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).name).to.equal("DuplicateZoneError");
    });
  });

  describe("persistent assignments", () => {
    it("assigns and clears a persistent instance", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      const assignment = await zoneManager.setPersistentAssignment(
        "office",
        "instance-a",
        start,
      );

      expect(assignment).to.not.equal(null);
      expect(assignment?.kind).to.equal("persistent");
      expect(assignment?.instanceId).to.equal("instance-a");

      const resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.persistentAssignment?.instanceId).to.equal(
        "instance-a",
      );
      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-a");
      expect(resolution.availability).to.equal("available");

      await zoneManager.setPersistentAssignment("office", null, start + 1_000);

      const cleared = await zoneManager.resolveAssignment("office");

      expect(cleared.persistentAssignment).to.equal(null);
      expect(cleared.effectiveAssignment).to.equal(null);
      expect(cleared.availability).to.equal("unassigned");
    });

    it("preserves assignment history when the persistent instance changes", async () => {
      const { zoneManager, zoneRepository } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      await zoneManager.setPersistentAssignment("office", "instance-a", start);

      await zoneManager.setPersistentAssignment(
        "office",
        "instance-b",
        start + 1_000,
      );

      const history = await zoneRepository.loadAssignments();

      expect(history).to.have.length(2);

      const previous = history.find(
        (assignment) => assignment.instanceId === "instance-a",
      );

      const current = history.find(
        (assignment) => assignment.instanceId === "instance-b",
      );

      expect(previous?.status).to.equal("ended");
      expect(previous?.endedAt).to.equal(new Date(start + 1_000).toISOString());
      expect(current?.status).to.equal("active");
    });

    it("rejects assignments to unknown instances", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      let error: unknown;

      try {
        await zoneManager.setPersistentAssignment(
          "office",
          "missing-instance",
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).name).to.equal("InvalidZoneAssignmentError");
    });

    it("does not publish a persistent assignment when persistence fails", async () => {
      const { zoneManager, zoneRepository } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      zoneRepository.failNextPersistentUpdate = true;

      let error: unknown;

      try {
        await zoneManager.setPersistentAssignment(
          "office",
          "instance-a",
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);

      const resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.persistentAssignment).to.equal(null);
      expect(resolution.effectiveAssignment).to.equal(null);
      expect(resolution.availability).to.equal("unassigned");
    });
  });

  describe("temporary assignments", () => {
    it("gives the newest active temporary assignment precedence", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      await zoneManager.setPersistentAssignment("office", "instance-a", start);

      await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-b",
        start + 1_000,
      );

      await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-c",
        start + 2_000,
      );

      const resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.persistentAssignment?.instanceId).to.equal(
        "instance-a",
      );
      expect(resolution.temporaryAssignments).to.have.length(2);
      expect(
        resolution.temporaryAssignments.map(
          (assignment) => assignment.activationOrder,
        ),
      ).to.deep.equal([1, 2]);
      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-c");
    });

    it("restores the next active temporary assignment when the newest ends", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      await zoneManager.setPersistentAssignment("office", "instance-a", start);

      const temporaryB = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-b",
        start + 1_000,
      );

      const temporaryC = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-c",
        start + 2_000,
      );

      await zoneManager.endTemporaryAssignment(
        "office",
        temporaryC.id,
        start + 3_000,
      );

      let resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-b");

      await zoneManager.endTemporaryAssignment(
        "office",
        temporaryB.id,
        start + 4_000,
      );

      resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-a");
    });

    it("handles temporary assignments ending out of activation order", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      await zoneManager.setPersistentAssignment("office", "instance-a", start);

      const temporaryB = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-b",
        start + 1_000,
      );

      const temporaryC = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-c",
        start + 2_000,
      );

      // Ending B first must not displace the newer active C.
      await zoneManager.endTemporaryAssignment(
        "office",
        temporaryB.id,
        start + 3_000,
      );

      let resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-c");

      // Ending C now restores A, not the already-ended B.
      await zoneManager.endTemporaryAssignment(
        "office",
        temporaryC.id,
        start + 4_000,
      );

      resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-a");
    });

    it("uses increasing activation order after an earlier assignment has ended", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      const first = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-a",
        start,
      );

      await zoneManager.endTemporaryAssignment(
        "office",
        first.id,
        start + 1_000,
      );

      const second = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-b",
        start + 2_000,
      );

      expect(first.activationOrder).to.equal(1);
      expect(second.activationOrder).to.equal(2);
    });

    it("does not publish a temporary assignment when persistence fails", async () => {
      const { zoneManager, zoneRepository } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      zoneRepository.failNextTemporaryActivation = true;

      let error: unknown;

      try {
        await zoneManager.activateTemporaryAssignment(
          "office",
          "instance-a",
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);

      const resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.temporaryAssignments).to.have.length(0);
      expect(resolution.effectiveAssignment).to.equal(null);
      expect(resolution.availability).to.equal("unassigned");
    });

    it("rejects ending an assignment that is not active", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      let error: unknown;

      try {
        await zoneManager.endTemporaryAssignment(
          "office",
          "missing-assignment",
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).name).to.equal("InvalidZoneAssignmentError");
    });
  });

  describe("assignment resolution", () => {
    it("retains an assignment when its instance is retired", async () => {
      const { zoneManager, instanceManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      await zoneManager.setPersistentAssignment("office", "instance-a", start);

      await instanceManager.retireInstance("instance-a", start + 1_000);

      const resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.persistentAssignment?.instanceId).to.equal(
        "instance-a",
      );
      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-a");
      expect(resolution.availability).to.equal("unavailable");
    });

    it("changes the persistent restoration target beneath an active temporary assignment", async () => {
      const { zoneManager } = await createTestManagers();

      await zoneManager.createZone("office", "Office", start);

      await zoneManager.setPersistentAssignment("office", "instance-a", start);

      const temporary = await zoneManager.activateTemporaryAssignment(
        "office",
        "instance-b",
        start + 1_000,
      );

      await zoneManager.setPersistentAssignment(
        "office",
        "instance-c",
        start + 2_000,
      );

      let resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.persistentAssignment?.instanceId).to.equal(
        "instance-c",
      );
      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-b");

      await zoneManager.endTemporaryAssignment(
        "office",
        temporary.id,
        start + 3_000,
      );

      resolution = await zoneManager.resolveAssignment("office");

      expect(resolution.effectiveAssignment?.instanceId).to.equal("instance-c");
    });
  });
});
