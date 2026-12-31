import type {
  EnvironmentalConditions,
  EnvironmentalInstance,
  EnvironmentDefinition,
} from "@sanctuary/environment-models";

import { advanceConditions } from "@sanctuary/simulation-core";
import { isEnvironmentalConditions } from "@sanctuary/environment-models";
import type { EnvironmentalInstanceRepository } from "./repository.js";

export interface InstanceClockOptions {
  /** Simulated seconds per real second. Must be finite and greater than zero. */
  timeRate?: number;

  /** Whether the simulation clock starts paused. */
  paused?: boolean;
}

export class InstanceNotFoundError extends Error {
  constructor(id: string) {
    super(`Environmental instance not found: ${id}`);
    this.name = "InstanceNotFoundError";
  }
}

export class DuplicateInstanceError extends Error {
  constructor(id: string) {
    super(`Environmental instance already exists: ${id}`);
    this.name = "DuplicateInstanceError";
  }
}

export class RetiredInstanceError extends Error {
  constructor(id: string) {
    super(`Environmental instance is retired: ${id}`);
    this.name = "RetiredInstanceError";
  }
}

export class UnknownEnvironmentError extends Error {
  constructor(environmentId: string) {
    super(`Unknown environment definition: ${environmentId}`);
    this.name = "UnknownEnvironmentError";
  }
}

export class InvalidInstanceConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidInstanceConfigurationError";
  }
}

export class InstanceManager {
  private readonly instances = new Map<string, EnvironmentalInstance>();
  private readonly definitions = new Map<string, EnvironmentDefinition>();

  private initialized = false;
  private operationQueue: Promise<void> = Promise.resolve();

  constructor(private readonly repository: EnvironmentalInstanceRepository) {}

  registerEnvironment(definition: EnvironmentDefinition): void {
    if (this.initialized) {
      throw new Error(
        "Environment definitions cannot be registered after initialization.",
      );
    }

    this.definitions.set(definition.id, structuredClone(definition));
  }

  /**
   * Load persisted instances and recover elapsed simulation time.
   * Must be called exactly once before other manager operations.
   */
  initialize(now = Date.now()): Promise<void> {
    return this.runExclusive(async () => {
      if (this.initialized) {
        throw new Error("InstanceManager has already been initialized.");
      }

      try {
        const restoredInstances = await this.repository.loadAll();

        for (const instance of restoredInstances) {
          if (this.instances.has(instance.id)) {
            throw new DuplicateInstanceError(instance.id);
          }

          this.instances.set(instance.id, structuredClone(instance));
        }

        // Recover instances that continued evolving while the server
        // was offline. Paused and retired instances remain unchanged.
        for (const id of this.instances.keys()) {
          await this.advanceInstance(id, now);
        }

        this.initialized = true;
      } catch (error) {
        this.instances.clear();
        throw error;
      }
    });
  }

  createInstance(
    id: string,
    environmentId: string,
    conditions: EnvironmentalConditions,
    now = Date.now(),
    clockOptions: InstanceClockOptions = {},
  ): Promise<EnvironmentalInstance> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      if (!this.definitions.has(environmentId)) {
        throw new UnknownEnvironmentError(environmentId);
      }

      if (this.instances.has(id)) {
        throw new DuplicateInstanceError(id);
      }

      const timeRate = clockOptions.timeRate ?? 60;
      const paused = clockOptions.paused ?? false;

      this.validateTimeRate(timeRate);
      this.validateConditions(conditions);

      const timestamp = new Date(now).toISOString();

      const instance: EnvironmentalInstance = {
        id,
        environmentId,
        createdAt: timestamp,
        updatedAt: timestamp,
        revision: 0,
        status: "active",
        retiredAt: null,
        simulatedAt: timestamp,
        simulatedTimeSeconds: 0,
        timeRate,
        paused,
        lastAdvancedAt: timestamp,
        conditions: { ...conditions },
      };

      await this.repository.create(instance);
      this.instances.set(id, instance);

      return structuredClone(instance);
    });
  }

  getInstance(
    id: string,
    now = Date.now(),
  ): Promise<EnvironmentalInstance | undefined> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      await this.advanceInstance(id, now);

      const instance = this.instances.get(id);

      return instance ? structuredClone(instance) : undefined;
    });
  }

  /** Returns all instances, including retired historical instances. */
  listInstances(now = Date.now()): Promise<EnvironmentalInstance[]> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      for (const id of this.instances.keys()) {
        await this.advanceInstance(id, now);
      }

      return [...this.instances.values()].map((instance) =>
        structuredClone(instance),
      );
    });
  }

  /** Returns only active instances. */
  listActiveInstances(now = Date.now()): Promise<EnvironmentalInstance[]> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      for (const [id, instance] of this.instances) {
        if (instance.status === "active") {
          await this.advanceInstance(id, now);
        }
      }

      return [...this.instances.values()]
        .filter((instance) => instance.status === "active")
        .map((instance) => structuredClone(instance));
    });
  }

  updateConditions(
    id: string,
    patch: Partial<EnvironmentalConditions>,
    now = Date.now(),
  ): Promise<EnvironmentalInstance> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      await this.advanceInstance(id, now);

      const current = this.getActiveInstanceOrThrow(id);
      const timestamp = this.effectiveTimestamp(current, now);

      const conditions = {
        ...current.conditions,
        ...patch,
      };

      this.validateConditions(conditions);

      const next: EnvironmentalInstance = {
        ...current,
        conditions,
        updatedAt: timestamp,
        revision: current.revision + 1,
      };

      await this.repository.update(next);
      this.instances.set(id, next);

      return structuredClone(next);
    });
  }

  setTimeRate(
    id: string,
    timeRate: number,
    now = Date.now(),
  ): Promise<EnvironmentalInstance> {
    return this.runExclusive(async () => {
      this.ensureInitialized();
      this.validateTimeRate(timeRate);

      // Advance using the previous rate before applying the new one.
      await this.advanceInstance(id, now);

      const current = this.getActiveInstanceOrThrow(id);

      if (current.timeRate === timeRate) {
        return structuredClone(current);
      }

      const timestamp = this.effectiveTimestamp(current, now);

      const next: EnvironmentalInstance = {
        ...current,
        timeRate,
        updatedAt: timestamp,
        revision: current.revision + 1,
      };

      await this.repository.update(next);
      this.instances.set(id, next);

      return structuredClone(next);
    });
  }

  setPaused(
    id: string,
    paused: boolean,
    now = Date.now(),
  ): Promise<EnvironmentalInstance> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      // Catch up to the moment of pausing using the previous clock state.
      await this.advanceInstance(id, now);

      const current = this.getActiveInstanceOrThrow(id);

      if (current.paused === paused) {
        return structuredClone(current);
      }

      const timestamp = this.effectiveTimestamp(current, now);

      const next: EnvironmentalInstance = {
        ...current,
        paused,
        lastAdvancedAt: timestamp,
        updatedAt: timestamp,
        revision: current.revision + 1,
      };

      await this.repository.update(next);
      this.instances.set(id, next);

      return structuredClone(next);
    });
  }

  retireInstance(id: string, now = Date.now()): Promise<EnvironmentalInstance> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      await this.advanceInstance(id, now);

      const current = this.getActiveInstanceOrThrow(id);
      const timestamp = this.effectiveTimestamp(current, now);

      const next: EnvironmentalInstance = {
        ...current,
        status: "retired",
        retiredAt: timestamp,
        updatedAt: timestamp,
        lastAdvancedAt: timestamp,
        revision: current.revision + 1,
      };

      await this.repository.update(next);
      this.instances.set(id, next);

      return structuredClone(next);
    });
  }

  private async advanceInstance(id: string, now: number): Promise<void> {
    const current = this.instances.get(id);

    if (!current || current.status === "retired" || current.paused) {
      return;
    }

    const storedTimestamp = Date.parse(current.lastAdvancedAt);

    // If the stored timestamp is invalid, use the supplied current time
    // as a safe starting point rather than producing invalid elapsed time.
    const previousTime = Number.isFinite(storedTimestamp)
      ? storedTimestamp
      : now;

    // Prevent a backwards system-clock adjustment from reversing time.
    const effectiveNow = Math.max(now, previousTime);
    const elapsedSeconds = (effectiveNow - previousTime) / 1000;

    if (elapsedSeconds <= 0) {
      return;
    }

    const elapsedSimulatedSeconds = elapsedSeconds * current.timeRate;

    const simulatedTimeSeconds =
      current.simulatedTimeSeconds + elapsedSimulatedSeconds;

    if (
      !Number.isFinite(elapsedSimulatedSeconds) ||
      elapsedSimulatedSeconds < 0 ||
      !Number.isFinite(simulatedTimeSeconds)
    ) {
      throw new InvalidInstanceConfigurationError(
        "Simulated time advancement must produce a finite, nonnegative value.",
      );
    }

    const timestamp = new Date(effectiveNow).toISOString();

    const next: EnvironmentalInstance = {
      ...current,
      simulatedTimeSeconds,
      conditions: advanceConditions(
        current.conditions,
        elapsedSimulatedSeconds,
      ),
      simulatedAt: timestamp,
      updatedAt: timestamp,
      lastAdvancedAt: timestamp,
      revision: current.revision + 1,
    };

    // Persist before publishing the updated in-memory state.
    await this.repository.update(next);
    this.instances.set(id, next);
  }

  private getActiveInstanceOrThrow(id: string): EnvironmentalInstance {
    const instance = this.instances.get(id);

    if (!instance) {
      throw new InstanceNotFoundError(id);
    }

    if (instance.status !== "active") {
      throw new RetiredInstanceError(id);
    }

    return instance;
  }

  private effectiveTimestamp(
    instance: EnvironmentalInstance,
    now: number,
  ): string {
    const previousTimestamp = Date.parse(instance.lastAdvancedAt);
    const effectiveNow = Number.isFinite(previousTimestamp)
      ? Math.max(now, previousTimestamp)
      : now;

    return new Date(effectiveNow).toISOString();
  }

  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        "InstanceManager must be initialized before use. Call initialize() first.",
      );
    }
  }

  private validateTimeRate(timeRate: number): void {
    if (!Number.isFinite(timeRate) || timeRate <= 0) {
      throw new InvalidInstanceConfigurationError(
        "Simulation time rate must be a finite number greater than zero.",
      );
    }
  }

  private validateConditions(conditions: EnvironmentalConditions): void {
    if (!isEnvironmentalConditions(conditions)) {
      throw new InvalidInstanceConfigurationError(
        "Invalid environmental conditions.",
      );
    }
  }

  /**
   * Serialize manager operations so asynchronous repository calls
   * cannot interleave and overwrite newer state.
   */
  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationQueue.then(operation);

    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );

    return result;
  }
}

export type {
  EnvironmentalInstanceHistoryRepository,
  EnvironmentalInstanceRepository,
} from "./repository.js";
export { InMemoryInstanceRepository } from "./in-memory-repository.js";
export {
  HistoricalRecordConflictError,
  InvalidHistoricalRecordError,
  InvalidHistoryCommitError,
  InvalidSnapshotError,
  RepositoryInstanceNotFoundError,
  SnapshotConflictError,
} from "./repository-errors.js";
