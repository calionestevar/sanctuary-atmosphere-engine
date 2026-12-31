import { isDeepStrictEqual } from "node:util";

import {
  isEnvironmentalInstance,
  isEnvironmentalInstanceSnapshot,
  isHistoricalRecordInput,
} from "@sanctuary/environment-models";
import type {
  CommittedHistoricalRecord,
  EnvironmentalInstance,
  EnvironmentalInstanceSnapshot,
  HistoricalRecordInput,
} from "@sanctuary/environment-models";

import {
  HistoricalRecordConflictError,
  InvalidHistoricalRecordError,
  InvalidHistoryCommitError,
  InvalidSnapshotError,
  RepositoryInstanceNotFoundError,
  SnapshotConflictError,
} from "./repository-errors.js";
import type { EnvironmentalInstanceHistoryRepository } from "./repository.js";

interface PreparedHistoricalRecords {
  readonly records: readonly CommittedHistoricalRecord[];
  readonly storedRecords: Map<string, CommittedHistoricalRecord>;
  readonly nextSequence: number;
}

function toHistoricalRecordInput(
  record: CommittedHistoricalRecord,
): HistoricalRecordInput {
  return {
    id: record.id,
    instanceId: record.instanceId,
    simulatedTimeSeconds: record.simulatedTimeSeconds,
    recordedAt: record.recordedAt,
    type: record.type,
    payload: record.payload,
    causedBy: record.causedBy,
  } as HistoricalRecordInput;
}

function prepareHistoricalRecords(
  instanceId: string,
  inputs: readonly HistoricalRecordInput[],
  existingRecords: ReadonlyMap<string, CommittedHistoricalRecord>,
  startingSequence: number,
): PreparedHistoricalRecords {
  const stagedRecords = new Map(existingRecords);
  const committedRecords: CommittedHistoricalRecord[] = [];
  let nextSequence = startingSequence;

  for (const input of inputs) {
    if (!isHistoricalRecordInput(input)) {
      throw new InvalidHistoricalRecordError(
        "Cannot append an invalid historical record.",
      );
    }

    if (input.instanceId !== instanceId) {
      throw new InvalidHistoricalRecordError(
        `Historical record "${input.id}" belongs to instance "${input.instanceId}", not "${instanceId}".`,
      );
    }

    const existing = stagedRecords.get(input.id);

    if (existing) {
      const existingInput = toHistoricalRecordInput(existing);
      const normalizedInput: HistoricalRecordInput = {
        ...structuredClone(input),
        causedBy: structuredClone(input.causedBy ?? []),
      };

      if (!isDeepStrictEqual(existingInput, normalizedInput)) {
        throw new HistoricalRecordConflictError(instanceId, input.id);
      }

      committedRecords.push(structuredClone(existing));
      continue;
    }

    if (!Number.isSafeInteger(nextSequence) || nextSequence <= 0) {
      throw new InvalidHistoryCommitError(
        `Cannot allocate a valid historical sequence for instance "${instanceId}".`,
      );
    }

    const committed: CommittedHistoricalRecord = {
      ...structuredClone(input),
      causedBy: structuredClone(input.causedBy ?? []),
      sequence: nextSequence,
    } as CommittedHistoricalRecord;

    stagedRecords.set(committed.id, committed);
    committedRecords.push(structuredClone(committed));

    nextSequence += 1;
  }

  return {
    records: committedRecords,
    storedRecords: stagedRecords,
    nextSequence,
  };
}

/**
 * In-memory implementation of the instance repository.
 *
 * Useful for tests and development. Data is not retained across
 * process restarts.
 *
 * Operations stage their changes before publishing them so that
 * multi-record commits provide all-or-nothing behavior.
 */
export class InMemoryInstanceRepository implements EnvironmentalInstanceHistoryRepository {
  private readonly instances = new Map<string, EnvironmentalInstance>();

  private readonly historicalRecords = new Map<
    string,
    Map<string, CommittedHistoricalRecord>
  >();

  private readonly nextSequences = new Map<string, number>();

  private readonly snapshots = new Map<
    string,
    Map<string, EnvironmentalInstanceSnapshot>
  >();

  async loadAll(): Promise<EnvironmentalInstance[]> {
    return [...this.instances.values()].map((instance) =>
      structuredClone(instance),
    );
  }

  async create(instance: EnvironmentalInstance): Promise<void> {
    this.validateInstance(instance);

    if (this.instances.has(instance.id)) {
      throw new Error(`Environmental instance already exists: ${instance.id}`);
    }

    this.instances.set(instance.id, structuredClone(instance));
    this.nextSequences.set(instance.id, 1);
  }

  async update(instance: EnvironmentalInstance): Promise<void> {
    this.validateInstance(instance);

    if (!this.instances.has(instance.id)) {
      throw new RepositoryInstanceNotFoundError(instance.id);
    }

    this.instances.set(instance.id, structuredClone(instance));
  }

  async appendHistoricalRecord(
    record: HistoricalRecordInput,
  ): Promise<CommittedHistoricalRecord> {
    if (!isHistoricalRecordInput(record)) {
      throw new InvalidHistoricalRecordError(
        "Cannot append an invalid historical record.",
      );
    }

    if (!this.instances.has(record.instanceId)) {
      throw new RepositoryInstanceNotFoundError(record.instanceId);
    }

    const existingRecords =
      this.historicalRecords.get(record.instanceId) ?? new Map();

    const prepared = prepareHistoricalRecords(
      record.instanceId,
      [record],
      existingRecords,
      this.nextSequences.get(record.instanceId) ?? 1,
    );

    this.historicalRecords.set(record.instanceId, prepared.storedRecords);
    this.nextSequences.set(record.instanceId, prepared.nextSequence);

    return structuredClone(prepared.records[0]!);
  }

  async updateWithHistory(
    instance: EnvironmentalInstance,
    records: readonly HistoricalRecordInput[],
  ): Promise<readonly CommittedHistoricalRecord[]> {
    this.validateInstance(instance);

    if (!this.instances.has(instance.id)) {
      throw new RepositoryInstanceNotFoundError(instance.id);
    }

    if (!Array.isArray(records) || records.length === 0) {
      throw new InvalidHistoryCommitError(
        "An atomic history update must include at least one historical record.",
      );
    }

    const existingRecords =
      this.historicalRecords.get(instance.id) ?? new Map();

    for (const record of records) {
      if (!isHistoricalRecordInput(record)) {
        throw new InvalidHistoricalRecordError(
          "Cannot commit an invalid historical record.",
        );
      }

      if (record.instanceId !== instance.id) {
        throw new InvalidHistoryCommitError(
          `Historical record "${record.id}" belongs to instance "${record.instanceId}", not "${instance.id}".`,
        );
      }
    }

    // Prepare and validate every record before changing repository state.
    const prepared = prepareHistoricalRecords(
      instance.id,
      records,
      existingRecords,
      this.nextSequences.get(instance.id) ?? 1,
    );

    // Clone all values before publishing any changes.
    const storedInstance = structuredClone(instance);
    const returnedRecords = structuredClone(prepared.records);

    // Publish the complete staged operation.
    this.instances.set(instance.id, storedInstance);
    this.historicalRecords.set(instance.id, prepared.storedRecords);
    this.nextSequences.set(instance.id, prepared.nextSequence);

    return returnedRecords;
  }

  async saveSnapshot(
    snapshot: EnvironmentalInstanceSnapshot,
  ): Promise<EnvironmentalInstanceSnapshot> {
    if (!isEnvironmentalInstanceSnapshot(snapshot)) {
      throw new InvalidSnapshotError("Cannot save an invalid snapshot.");
    }

    if (!this.instances.has(snapshot.instanceId)) {
      throw new RepositoryInstanceNotFoundError(snapshot.instanceId);
    }

    const instanceSnapshots =
      this.snapshots.get(snapshot.instanceId) ?? new Map();

    const existing = instanceSnapshots.get(snapshot.id);

    if (existing) {
      if (!isDeepStrictEqual(existing, snapshot)) {
        throw new SnapshotConflictError(snapshot.instanceId, snapshot.id);
      }

      return structuredClone(existing);
    }

    const highestCommittedSequence =
      (this.nextSequences.get(snapshot.instanceId) ?? 1) - 1;

    if (snapshot.historySequence > highestCommittedSequence) {
      throw new InvalidSnapshotError(
        `Snapshot history sequence ${snapshot.historySequence} exceeds the highest committed sequence ${highestCommittedSequence} for instance "${snapshot.instanceId}".`,
      );
    }

    const storedSnapshot = structuredClone(snapshot);
    const updatedSnapshots = new Map(instanceSnapshots);

    updatedSnapshots.set(snapshot.id, storedSnapshot);
    this.snapshots.set(snapshot.instanceId, updatedSnapshots);

    return structuredClone(storedSnapshot);
  }

  private validateInstance(instance: EnvironmentalInstance): void {
    if (!isEnvironmentalInstance(instance)) {
      throw new Error("Invalid environmental instance.");
    }
  }
}
