import { expect } from "chai";

import {
  InMemoryInstanceRepository,
  InstanceManager,
  InvalidInstanceConfigurationError,
} from "../src/index.ts";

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

    it("recovers downtime using the persisted non-default time rate", async () => {
      const repository = new InMemoryInstanceRepository();
      const originalManager = await createManager(start, repository);

      await originalManager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 120 },
      );

      const restoredManager = await createManager(start + 10_000, repository);

      const restored = await restoredManager.getInstance(
        "woodland-1",
        start + 10_000,
      );

      expect(restored?.timeRate).to.equal(120);
      expect(restored?.conditions.timeOfDayMinutes).to.equal(620);
      expect(restored?.simulatedTimeSeconds).to.equal(1200);
      expect(restored?.lastAdvancedAt).to.equal("2026-01-01T12:00:10.000Z");
    });

    it("does not double-count downtime across successive restarts", async () => {
      const repository = new InMemoryInstanceRepository();
      const originalManager = await createManager(start, repository);

      await originalManager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 60 },
      );

      // First restart: recover the first 10 seconds of downtime.
      const firstRestoredManager = await createManager(
        start + 10_000,
        repository,
      );

      const firstRestored = await firstRestoredManager.getInstance(
        "woodland-1",
        start + 10_000,
      );

      expect(firstRestored?.simulatedTimeSeconds).to.equal(600);
      expect(firstRestored?.lastAdvancedAt).to.equal(
        "2026-01-01T12:00:10.000Z",
      );

      // Second restart: recover only the next 10 seconds.
      const secondRestoredManager = await createManager(
        start + 20_000,
        repository,
      );

      const secondRestored = await secondRestoredManager.getInstance(
        "woodland-1",
        start + 20_000,
      );

      expect(secondRestored?.simulatedTimeSeconds).to.equal(1200);
      expect(secondRestored?.conditions.timeOfDayMinutes).to.equal(620);
      expect(secondRestored?.lastAdvancedAt).to.equal(
        "2026-01-01T12:00:20.000Z",
      );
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
      expect(restored?.lastAdvancedAt).to.equal("2026-01-01T12:00:00.000Z");
      expect(restored?.simulatedAt).to.equal("2026-01-01T12:00:00.000Z");
      expect(restored?.updatedAt).to.equal("2026-01-01T12:00:00.000Z");
      expect(restored?.revision).to.equal(0);
    });

    it("can safely retry initialization after a downtime recovery persistence failure", async () => {
      const repository = new InMemoryInstanceRepository();
      const originalManager = await createManager(start, repository);

      await originalManager.createInstance(
        "woodland-1",
        environment.id,
        initialConditions,
        start,
        { timeRate: 60 },
      );

      await originalManager.createInstance(
        "woodland-2",
        environment.id,
        initialConditions,
        start,
        { timeRate: 60 },
      );

      let shouldFail = true;

      const failingRepository = {
        loadAll: () => repository.loadAll(),
        create: (instance: EnvironmentalInstance) =>
          repository.create(instance),
        update: async (instance: EnvironmentalInstance) => {
          if (instance.id === "woodland-2" && shouldFail) {
            shouldFail = false;
            throw new Error("Simulated recovery persistence failure");
          }

          await repository.update(instance);
        },
      };

      const failedManager = new InstanceManager(failingRepository);
      failedManager.registerEnvironment(environment);

      let error: unknown;

      try {
        await failedManager.initialize(start + 10_000);
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(Error);
      expect((error as Error).message).to.equal(
        "Simulated recovery persistence failure",
      );

      // The first recovery was persisted; the second was not.
      const afterFailure = await repository.loadAll();
      const firstAfterFailure = afterFailure.find(
        (instance) => instance.id === "woodland-1",
      );

      const secondAfterFailure = afterFailure.find(
        (instance) => instance.id === "woodland-2",
      );

      expect(firstAfterFailure?.simulatedTimeSeconds).to.equal(600);
      expect(firstAfterFailure?.lastAdvancedAt).to.equal(
        "2026-01-01T12:00:10.000Z",
      );

      expect(secondAfterFailure?.simulatedTimeSeconds).to.equal(0);
      expect(secondAfterFailure?.lastAdvancedAt).to.equal(
        "2026-01-01T12:00:00.000Z",
      );

      // A failed initialization must not expose partially restored state.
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

      // Retry from the persisted recovery boundaries.
      await failedManager.initialize(start + 20_000);

      const first = await failedManager.getInstance(
        "woodland-1",
        start + 20_000,
      );

      const second = await failedManager.getInstance(
        "woodland-2",
        start + 20_000,
      );

      // woodland-1 advances only another 10 seconds, not 20.
      expect(first?.simulatedTimeSeconds).to.equal(1200);
      expect(first?.conditions.timeOfDayMinutes).to.equal(620);
      expect(first?.lastAdvancedAt).to.equal("2026-01-01T12:00:20.000Z");

      // woodland-2 recovers the full 20 seconds.
      expect(second?.simulatedTimeSeconds).to.equal(1200);
      expect(second?.conditions.timeOfDayMinutes).to.equal(620);
      expect(second?.lastAdvancedAt).to.equal("2026-01-01T12:00:20.000Z");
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

    it("rejects invalid instances", async () => {
      const manager = await createManager();

      let error: unknown;

      try {
        await manager.createInstance(
          "woodland-1",
          environment.id,
          {
            ...initialConditions,
            temperatureCelsius: "hot" as unknown as number,
          },
          start,
        );
      } catch (caught) {
        error = caught;
      }

      expect(error).to.be.instanceOf(InvalidInstanceConfigurationError);
      expect((error as InvalidInstanceConfigurationError).message).to.equal(
        "Invalid environmental conditions.",
      );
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

      expect(error).to.be.instanceOf(InvalidInstanceConfigurationError);
      expect((error as InvalidInstanceConfigurationError).message).to.equal(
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
      expect(restored?.retiredAt).to.equal("2026-01-01T12:00:10.000Z");
      expect(restored?.lastAdvancedAt).to.equal("2026-01-01T12:00:10.000Z");
      expect(restored?.simulatedAt).to.equal("2026-01-01T12:00:10.000Z");
      expect(restored?.updatedAt).to.equal("2026-01-01T12:00:10.000Z");
      expect(restored?.revision).to.equal(2);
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
