import type { EnvironmentalInstance } from "@sanctuary/environment-models";

/**
 * Persistence boundary for environmental instances.
 *
 * Implementations must:
 * - Return independent instance objects from loadAll().
 * - Reject create() when an instance ID already exists.
 * - Reject update() when an instance ID does not exist.
 * - Persist the complete instance state, including clock and lifecycle data.
 * - Retain retired instances; retirement is not deletion.
 */
export interface EnvironmentalInstanceRepository {
  /** Load all instances, including retired instances. */
  loadAll(): Promise<EnvironmentalInstance[]>;

  /** Persist a new instance. Must reject duplicate IDs. */
  create(instance: EnvironmentalInstance): Promise<void>;

  /** Persist changes to an existing instance. */
  update(instance: EnvironmentalInstance): Promise<void>;
}
