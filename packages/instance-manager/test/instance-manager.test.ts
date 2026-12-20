import { expect } from "chai";

import { InMemoryInstanceRepository, InstanceManager } from "../src/index.ts";

import type {
  EnvironmentalConditions,
  EnvironmentalInstance,
  EnvironmentDefinition,
} from "@sanctuary/environment-models";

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

const start = Date.parse("2026-01-01T12:00:00.000Z");

async function createManager(
  now = start,
  repository = new InMemoryInstanceRepository(),
): Promise<InstanceManager> {
  const manager = new InstanceManager(repository);
  manager.registerEnvironment(environment);
  await manager.initialize(now);
  return manager;
}

describe("InstanceManager", () => {
  describe("initialization", () => {
    it("requires initialization before operations", async () => {
      const manager = new InstanceManager(new InMemoryInstanceRepository());
      manager.registerEnvironment(environment);

      let error: unknown;

      try {
        await manager.listInstances();
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.include(
        "must be initialized before use",
      );
    });

    it("rejects repeated initialization", async () => {
      const manager = await createManager();

      let error: unknown;

      try {
        await manager.initialize();
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "InstanceManager has already been initialized.",
      );
    });

    it("restores persisted instances and advances them across downtime", async () => {
      const repository = new InMemoryInstanceRepository();
      const originalManager = await createManager(start, repository);

      await originalManager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 60 },
      );

      // Simulate a server restart 10 seconds later.
      const restoredManager = await createManager(start + 10_000, repository);

      const restored = await restoredManager.getInstance(
        "woodland-1",
        start + 10_000,
      );

      expect(restored?.conditions.timeOfDayMinutes).to.equal(610);
      expect(restored?.simulatedTimeSeconds).to.equal(600);
      expect(restored?.lastAdvancedAt).to.equal("2026-01-01T12:00:10.000Z");
    });

    it("does not advance paused instances across downtime", async () => {
      const repository = new InMemoryInstanceRepository();
      const originalManager = await createManager(start, repository);

      await originalManager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { paused: true },
      );

      const restoredManager = await createManager(start + 60_000, repository);

      const restored = await restoredManager.getInstance(
        "woodland-1",
        start + 60_000,
      );

      expect(restored?.conditions.timeOfDayMinutes).to.equal(600);
      expect(restored?.simulatedTimeSeconds).to.equal(0);
      expect(restored?.paused).to.equal(true);
    });
  });

  describe("createInstance", () => {
    it("creates an instance with the default clock settings", async () => {
      const manager = await createManager();

      const instance = await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      expect(instance.timeRate).to.equal(60);
      expect(instance.simulatedTimeSeconds).to.equal(0);
      expect(instance.paused).to.equal(false);
      expect(instance.status).to.equal("active");
      expect(instance.retiredAt).to.equal(null);
      expect(instance.conditions.timeOfDayMinutes).to.equal(600);
      expect(instance.lastAdvancedAt).to.equal("2026-01-01T12:00:00.000Z");
    });

    it("accepts custom clock settings", async () => {
      const manager = await createManager();

      const instance = await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 120, paused: true },
      );

      expect(instance.timeRate).to.equal(120);
      expect(instance.paused).to.equal(true);
    });

    it("rejects invalid time rates", async () => {
      const manager = await createManager();

      let error: unknown;

      try {
        await manager.createInstance(
          "woodland-1",
          environment.id,
          initialConditions,
          start,
          { timeRate: 0 },
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "Simulation time rate must be a finite number greater than zero.",
      );
    });

    it("rejects invalid environmental conditions", async () => {
      const manager = await createManager();

      const invalidConditions: EnvironmentalConditions = {
        ...initialConditions,
        timeOfDayMinutes: 1440,
      };

      let error: unknown;

      try {
        await manager.createInstance(
          "woodland-1",
          environment.id,
          invalidConditions,
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "Invalid environmental conditions.",
      );

      expect(await manager.getInstance("woodland-1", start)).to.equal(
        undefined,
      );
    });

    it("persists newly created instances", async () => {
      const repository = new InMemoryInstanceRepository();
      const manager = await createManager(start, repository);

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      const stored = await repository.loadAll();

      expect(stored).to.have.length(1);
      expect(stored[0]?.id).to.equal("woodland-1");
    });
  });

  describe("condition updates", () => {
    it("accepts valid partial condition updates", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      const updated = await manager.updateConditions(
        "woodland-1",
        { weather: "rain" },
        start,
      );

      expect(updated.conditions.weather).to.equal("rain");
      expect(updated.conditions.timeOfDayMinutes).to.equal(600);
      expect(updated.conditions.wind).to.equal(5);
      expect(updated.conditions.temperatureCelsius).to.equal(20);
    });

    it("rejects invalid condition updates without changing state", async () => {
      const repository = new InMemoryInstanceRepository();
      const manager = await createManager(start, repository);

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      let error: unknown;

      try {
        await manager.updateConditions("woodland-1", { wind: -1 }, start);
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "Invalid environmental conditions.",
      );

      const instance = await manager.getInstance("woodland-1", start);
      const stored = await repository.loadAll();

      expect(instance?.conditions).to.deep.equal(initialConditions);
      expect(stored[0]?.conditions).to.deep.equal(initialConditions);
      expect(instance?.revision).to.equal(0);
      expect(stored[0]?.revision).to.equal(0);
    });
  });

  describe("simulation advancement", () => {
    it("advances at the configured rate", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 60 },
      );

      const instance = await manager.getInstance("woodland-1", start + 10_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(610);
      expect(instance?.simulatedTimeSeconds).to.equal(600);
    });

    it("does not advance while paused", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { paused: true },
      );

      const instance = await manager.getInstance("woodland-1", start + 60_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(600);
      expect(instance?.simulatedTimeSeconds).to.equal(0);
    });

    it("does not accumulate paused time after resuming", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.setPaused("woodland-1", true, start + 10_000);
      await manager.setPaused("woodland-1", false, start + 110_000);

      const instance = await manager.getInstance("woodland-1", start + 120_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(620);
      expect(instance?.simulatedTimeSeconds).to.equal(1200);
    });

    it("persists clock advancement", async () => {
      const repository = new InMemoryInstanceRepository();
      const manager = await createManager(start, repository);

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.getInstance("woodland-1", start + 10_000);

      const stored = await repository.loadAll();

      expect(stored[0]?.conditions.timeOfDayMinutes).to.equal(610);
      expect(stored[0]?.simulatedTimeSeconds).to.equal(600);
    });

    it("converts real elapsed time using the instance time rate", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 0.5 },
      );

      const instance = await manager.getInstance("woodland-1", start + 120_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(601);
      expect(instance?.simulatedTimeSeconds).to.equal(60);
    });

    it("preserves fractional simulated seconds", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 0.5 },
      );

      const instance = await manager.getInstance("woodland-1", start + 500);

      expect(instance?.simulatedTimeSeconds).to.equal(0.25);
    });
  });

  describe("time-rate changes", () => {
    it("applies a new rate only after the rate change", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 60 },
      );

      await manager.setTimeRate("woodland-1", 120, start + 10_000);

      const instance = await manager.getInstance("woodland-1", start + 20_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(630);
      expect(instance?.simulatedTimeSeconds).to.equal(1800);
    });
  });

  describe("clock rollback", () => {
    it("does not reverse simulation time when the system clock moves backward", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.getInstance("woodland-1", start + 10_000);

      const instance = await manager.getInstance("woodland-1", start + 5_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(610);
      expect(instance?.lastAdvancedAt).to.equal("2026-01-01T12:00:10.000Z");
      expect(instance?.simulatedTimeSeconds).to.equal(600);
    });
  });

  describe("instance retirement", () => {
    it("retires an instance while preserving its historical state", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      const retired = await manager.retireInstance(
        "woodland-1",
        start + 10_000,
      );

      expect(retired.status).to.equal("retired");
      expect(retired.retiredAt).to.equal("2026-01-01T12:00:10.000Z");
      expect(retired.conditions.timeOfDayMinutes).to.equal(610);
      expect(retired.simulatedTimeSeconds).to.equal(600);
    });

    it("includes retired instances in historical listings", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.retireInstance("woodland-1", start + 10_000);

      const all = await manager.listInstances(start + 20_000);
      const active = await manager.listActiveInstances(start + 20_000);

      expect(all).to.have.length(1);
      expect(all[0]?.status).to.equal("retired");
      expect(active).to.have.length(0);
    });

    it("does not advance retired instances", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.retireInstance("woodland-1", start + 10_000);

      const instance = await manager.getInstance("woodland-1", start + 60_000);

      expect(instance?.conditions.timeOfDayMinutes).to.equal(610);
      expect(instance?.revision).to.equal(2);
      expect(instance?.simulatedTimeSeconds).to.equal(600);
    });

    it("rejects state changes to retired instances", async () => {
      const manager = await createManager();

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.retireInstance("woodland-1", start + 10_000);

      let error: unknown;

      try {
        await manager.setPaused("woodland-1", true, start + 20_000);
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "Environmental instance is retired: woodland-1",
      );
    });

    it("persists retirement across manager restarts", async () => {
      const repository = new InMemoryInstanceRepository();
      const manager = await createManager(start, repository);

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
      );

      await manager.retireInstance("woodland-1", start + 10_000);

      const restoredManager = await createManager(start + 60_000, repository);

      const restored = await restoredManager.getInstance(
        "woodland-1",
        start + 60_000,
      );

      expect(restored?.status).to.equal("retired");
      expect(restored?.conditions.timeOfDayMinutes).to.equal(610);
      expect(restored?.simulatedTimeSeconds).to.equal(600);
    });
  });

  describe("repository failure handling", () => {
    it("does not publish a new instance when repository creation fails", async () => {
      const repository = new InMemoryInstanceRepository();

      const failingRepository = {
        loadAll: () => repository.loadAll(),
        create: async () => {
          throw new Error("Simulated storage failure");
        },
        update: (instance: EnvironmentalInstance) =>
          repository.update(instance),
      };

      const manager = new InstanceManager(failingRepository);
      manager.registerEnvironment(environment);
      await manager.initialize(start);

      let error: unknown;

      try {
        await manager.createInstance(
          "woodland-1",
          environment.id,
          initialConditions,
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal("Simulated storage failure");

      expect(await manager.getInstance("woodland-1", start)).to.equal(
        undefined,
      );
    });

    it("does not persist or publish simulated-time overflow", async () => {
      const repository = new InMemoryInstanceRepository();
      const manager = await createManager(start, repository);

      await manager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: Number.MAX_VALUE },
      );

      let error: unknown;

      try {
        await manager.getInstance("woodland-1", start + 2_000);
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);

      const stored = await repository.loadAll();

      expect(stored[0]?.simulatedTimeSeconds).to.equal(0);
      expect(stored[0]?.conditions).to.deep.equal(initialConditions);
      expect(stored[0]?.revision).to.equal(0);

      const unchanged = await manager.getInstance("woodland-1", start);

      expect(unchanged?.simulatedTimeSeconds).to.equal(0);
      expect(unchanged?.conditions).to.deep.equal(initialConditions);
      expect(unchanged?.revision).to.equal(0);
    });
  });
});
