import type {
  EnvironmentalConditions,
  EnvironmentalInstance,
  EnvironmentDefinition,
} from "@sanctuary/environment-models";
import { advanceConditions } from "@sanctuary/simulation-core";

export class InstanceManager {
  private readonly instances = new Map<string, EnvironmentalInstance>();
  private readonly definitions = new Map<string, EnvironmentDefinition>();
  private readonly lastAdvancedAt = new Map<string, number>();

  registerEnvironment(definition: EnvironmentDefinition): void {
    this.definitions.set(definition.id, definition);
  }

  createInstance(id: string, environmentId: string, conditions: EnvironmentalConditions, now = Date.now()): EnvironmentalInstance {
    if (!this.definitions.has(environmentId)) throw new Error(`Unknown environment definition: ${environmentId}`);
    if (this.instances.has(id)) throw new Error(`Environmental instance already exists: ${id}`);
    const timestamp = new Date(now).toISOString();
    const instance: EnvironmentalInstance = {
      id, environmentId, createdAt: timestamp, updatedAt: timestamp,
      revision: 0, simulatedAt: timestamp, conditions: { ...conditions },
    };
    this.instances.set(id, instance);
    this.lastAdvancedAt.set(id, now);
    return structuredClone(instance);
  }

  getInstance(id: string, now = Date.now()): EnvironmentalInstance | undefined {
    this.advanceInstance(id, now);
    const instance = this.instances.get(id);
    return instance ? structuredClone(instance) : undefined;
  }

  listInstances(now = Date.now()): EnvironmentalInstance[] {
    for (const id of this.instances.keys()) this.advanceInstance(id, now);
    return [...this.instances.values()].map((instance) => structuredClone(instance));
  }

  updateConditions(id: string, patch: Partial<EnvironmentalConditions>, now = Date.now()): EnvironmentalInstance {
    this.advanceInstance(id, now);
    const current = this.instances.get(id);
    if (!current) throw new Error(`Unknown environmental instance: ${id}`);
    const next: EnvironmentalInstance = {
      ...current,
      conditions: { ...current.conditions, ...patch },
      updatedAt: new Date(now).toISOString(),
      revision: current.revision + 1,
    };
    this.instances.set(id, next);
    return structuredClone(next);
  }

  private advanceInstance(id: string, now: number): void {
    const current = this.instances.get(id);
    const previous = this.lastAdvancedAt.get(id);
    if (!current || previous === undefined) return;
    const elapsedSeconds = Math.max(0, (now - previous) / 1000);
    if (elapsedSeconds === 0) return;
    const timestamp = new Date(now).toISOString();
    this.instances.set(id, {
      ...current,
      conditions: advanceConditions(current.conditions, elapsedSeconds),
      simulatedAt: timestamp,
      updatedAt: timestamp,
      revision: current.revision + 1,
    });
    this.lastAdvancedAt.set(id, now);
  }
}
