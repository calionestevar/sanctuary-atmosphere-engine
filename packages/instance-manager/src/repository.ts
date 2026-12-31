import type {
  CommittedHistoricalRecord,
  EnvironmentalInstance,
  EnvironmentalInstanceSnapshot,
  HistoricalRecordInput,
} from "@sanctuary/environment-models";

/**
 * Persistence boundary for authoritative environmental instances.
 *
 * Implementations must:
 * - Return independent instance objects from loadAll().
 * - Reject create() when an instance ID already exists.
 * - Reject update() when an instance ID does not exist.
 * - Persist complete authoritative instance state.
 * - Retain retired instances; retirement is not deletion.
 */
export interface EnvironmentalInstanceRepository {
  loadAll(): Promise<EnvironmentalInstance[]>;
  create(instance: EnvironmentalInstance): Promise<void>;
  update(instance: EnvironmentalInstance): Promise<void>;
}

/**
 * Extended persistence boundary for environmental instances and history.
 *
 * Implementations must:
 * - Enforce historical record identity within each owning instance.
 * - Treat identical retries of a historical record as idempotent.
 * - Reject reuse of a historical record ID with different content.
 * - Assign monotonically increasing per-instance record sequences.
 * - Preserve committed historical records.
 * - Enforce snapshot identity within each owning instance.
 * - Treat identical snapshot retries as idempotent.
 * - Reject reuse of a snapshot ID with different content.
 * - Return independent objects from all history operations.
 * - Make updateWithHistory() atomic.
 */
export interface EnvironmentalInstanceHistoryRepository extends EnvironmentalInstanceRepository {
  appendHistoricalRecord(
    record: HistoricalRecordInput,
  ): Promise<CommittedHistoricalRecord>;

  updateWithHistory(
    instance: EnvironmentalInstance,
    records: readonly HistoricalRecordInput[],
  ): Promise<readonly CommittedHistoricalRecord[]>;

  saveSnapshot(
    snapshot: EnvironmentalInstanceSnapshot,
  ): Promise<EnvironmentalInstanceSnapshot>;
}
