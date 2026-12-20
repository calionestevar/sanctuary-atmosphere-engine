import type { EnvironmentalInstance } from "@sanctuary/environment-models";
import type { EnvironmentalInstanceRepository } from "./repository.js";

/**
 * In-memory implementation of the instance repository.
 *
 * Useful for tests and development. Data is not retained across
 * process restarts.
 */
export class InMemoryInstanceRepository implements EnvironmentalInstanceRepository {
  private readonly instances = new Map<string, EnvironmentalInstance>();

  async loadAll(): Promise<EnvironmentalInstance[]> {
    return [...this.instances.values()].map((instance) =>
      structuredClone(instance),
    );
  }

  async create(instance: EnvironmentalInstance): Promise<void> {
    if (this.instances.has(instance.id)) {
      throw new Error(`Environmental instance already exists: ${instance.id}`);
    }

    this.instances.set(instance.id, structuredClone(instance));
  }

  async update(instance: EnvironmentalInstance): Promise<void> {
    if (!this.instances.has(instance.id)) {
      throw new Error(`Environmental instance not found: ${instance.id}`);
    }

    this.instances.set(instance.id, structuredClone(instance));
  }
}
