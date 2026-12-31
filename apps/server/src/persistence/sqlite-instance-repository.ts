import { isDeepStrictEqual } from "node:util";
import {
  isCommittedHistoricalRecord,
  isEnvironmentalInstance,
  isEnvironmentalInstanceSnapshot,
  isHistoricalRecordInput,
  type CommittedHistoricalRecord,
  type EnvironmentalInstance,
  type EnvironmentalInstanceSnapshot,
  type HistoricalRecordInput,
} from "@sanctuary/environment-models";
import type { EnvironmentalInstanceHistoryRepository } from "@sanctuary/instance-manager";
import {
  HistoricalRecordConflictError,
  InvalidHistoricalRecordError,
  InvalidHistoryCommitError,
  InvalidSnapshotError,
  RepositoryInstanceNotFoundError,
  SnapshotConflictError,
} from "@sanctuary/instance-manager";
import type { SqliteConnection } from "./sqlite-database.js";

/**
 * SQLite-backed persistence for environmental instances.
 *
 * The shared SqliteDatabase owns connection initialization, migrations,
 * and shutdown. Simulation behavior remains the responsibility
 * of InstanceManager.
 */
export class SqliteInstanceRepository implements EnvironmentalInstanceHistoryRepository {
  constructor(private readonly database: SqliteConnection) {}

  async loadAll(): Promise<EnvironmentalInstance[]> {
    const rows = this.database
      .prepare(
        `SELECT
          id,
          environment_id,
          created_at,
          updated_at,
          revision,
          status,
          retired_at,
          simulated_at,
          simulated_time_seconds,
          time_rate,
          paused,
          last_advanced_at,
          conditions_json
        FROM environmental_instances
        ORDER BY created_at, id`,
      )
      .all() as InstanceRow[];

    return rows.map((row) => this.toInstance(row));
  }

  async create(instance: EnvironmentalInstance): Promise<void> {
    this.validateInstance(instance);

    this.database
      .prepare(
        `INSERT INTO environmental_instances (
          id,
          environment_id,
          created_at,
          updated_at,
          revision,
          status,
          retired_at,
          simulated_at,
          simulated_time_seconds,
          time_rate,
          paused,
          last_advanced_at,
          conditions_json
        ) VALUES (
          @id,
          @environmentId,
          @createdAt,
          @updatedAt,
          @revision,
          @status,
          @retiredAt,
          @simulatedAt,
          @simulatedTimeSeconds,
          @timeRate,
          @paused,
          @lastAdvancedAt,
          @conditionsJson
        )`,
      )
      .run(this.toRow(instance));
  }

  async update(instance: EnvironmentalInstance): Promise<void> {
    this.validateInstance(instance);

    const result = this.database
      .prepare(
        `UPDATE environmental_instances
        SET
          environment_id = @environmentId,
          created_at = @createdAt,
          updated_at = @updatedAt,
          revision = @revision,
          status = @status,
          retired_at = @retiredAt,
          simulated_at = @simulatedAt,
          simulated_time_seconds = @simulatedTimeSeconds,
          time_rate = @timeRate,
          paused = @paused,
          last_advanced_at = @lastAdvancedAt,
          conditions_json = @conditionsJson
        WHERE id = @id`,
      )
      .run(this.toRow(instance));

    if (result.changes !== 1) {
      throw new RepositoryInstanceNotFoundError(instance.id);
    }
  }

  async appendHistoricalRecord(
    record: HistoricalRecordInput,
  ): Promise<CommittedHistoricalRecord> {
    const normalizedRecord = this.normalizeHistoricalRecord(record);

    const append = this.database.transaction(() =>
      this.appendHistoricalRecordInTransaction(normalizedRecord),
    );

    return append.immediate();
  }

  async updateWithHistory(
    instance: EnvironmentalInstance,
    records: readonly HistoricalRecordInput[],
  ): Promise<readonly CommittedHistoricalRecord[]> {
    this.validateInstance(instance);

    if (!Array.isArray(records) || records.length === 0) {
      throw new InvalidHistoryCommitError(
        "An atomic historical update requires at least one record.",
      );
    }

    const normalizedRecords = Array.from(records, (record) => {
      const normalized = this.normalizeHistoricalRecord(record);

      if (normalized.instanceId !== instance.id) {
        throw new InvalidHistoryCommitError(
          `Historical record instance mismatch: ${normalized.id}`,
        );
      }

      return normalized;
    });

    const update = this.database.transaction(() => {
      const result = this.database
        .prepare(
          `UPDATE environmental_instances
          SET
            environment_id = @environmentId,
            created_at = @createdAt,
            updated_at = @updatedAt,
            revision = @revision,
            status = @status,
            retired_at = @retiredAt,
            simulated_at = @simulatedAt,
            simulated_time_seconds = @simulatedTimeSeconds,
            time_rate = @timeRate,
            paused = @paused,
            last_advanced_at = @lastAdvancedAt,
            conditions_json = @conditionsJson
          WHERE id = @id`,
        )
        .run(this.toRow(instance));

      if (result.changes !== 1) {
        throw new RepositoryInstanceNotFoundError(instance.id);
      }

      return normalizedRecords.map((record) =>
        this.appendHistoricalRecordInTransaction(record),
      );
    });

    return structuredClone(update.immediate());
  }

  async saveSnapshot(
    snapshot: EnvironmentalInstanceSnapshot,
  ): Promise<EnvironmentalInstanceSnapshot> {
    if (!isEnvironmentalInstanceSnapshot(snapshot)) {
      throw new InvalidSnapshotError(
        "Invalid environmental instance snapshot.",
      );
    }

    const normalizedSnapshot = structuredClone(snapshot);

    const save = this.database.transaction(() => {
      const instance = this.database
        .prepare(
          `SELECT id
           FROM environmental_instances
           WHERE id = ?`,
        )
        .get(normalizedSnapshot.instanceId);

      if (!instance) {
        throw new RepositoryInstanceNotFoundError(
          normalizedSnapshot.instanceId,
        );
      }

      const existing = this.database
        .prepare(
          `SELECT
            id,
            instance_id,
            simulated_time_seconds,
            history_sequence,
            captured_at,
            state_json
          FROM instance_snapshots
          WHERE instance_id = @instanceId
            AND id = @id`,
        )
        .get({
          instanceId: normalizedSnapshot.instanceId,
          id: normalizedSnapshot.id,
        }) as SnapshotRow | undefined;

      if (existing) {
        const committed = this.toSnapshot(existing);

        if (!isDeepStrictEqual(committed, normalizedSnapshot)) {
          throw new SnapshotConflictError(
            normalizedSnapshot.instanceId,
            normalizedSnapshot.id,
          );
        }

        return committed;
      }

      const counter = this.database
        .prepare(
          `SELECT last_sequence
           FROM instance_history_counters
           WHERE instance_id = ?`,
        )
        .get(normalizedSnapshot.instanceId) as
        { last_sequence: number } | undefined;

      const highestSequence = counter?.last_sequence ?? 0;

      if (!Number.isSafeInteger(highestSequence) || highestSequence < 0) {
        throw new InvalidHistoryCommitError(
          `Invalid history sequence counter for instance: ${normalizedSnapshot.instanceId}`,
        );
      }

      if (normalizedSnapshot.historySequence > highestSequence) {
        throw new InvalidHistoryCommitError(
          `Snapshot history sequence exceeds committed history: ${normalizedSnapshot.id}`,
        );
      }

      this.database
        .prepare(
          `INSERT INTO instance_snapshots (
            id,
            instance_id,
            simulated_time_seconds,
            history_sequence,
            captured_at,
            state_json
          ) VALUES (
            @id,
            @instanceId,
            @simulatedTimeSeconds,
            @historySequence,
            @capturedAt,
            @stateJson
          )`,
        )
        .run({
          id: normalizedSnapshot.id,
          instanceId: normalizedSnapshot.instanceId,
          simulatedTimeSeconds: normalizedSnapshot.simulatedTimeSeconds,
          historySequence: normalizedSnapshot.historySequence,
          capturedAt: normalizedSnapshot.capturedAt,
          stateJson: this.serializeJson(
            normalizedSnapshot.state,
            `snapshot state: ${normalizedSnapshot.id}`,
          ),
        });

      const inserted = this.database
        .prepare(
          `SELECT
            id,
            instance_id,
            simulated_time_seconds,
            history_sequence,
            captured_at,
            state_json
          FROM instance_snapshots
          WHERE instance_id = @instanceId
            AND id = @id`,
        )
        .get({
          instanceId: normalizedSnapshot.instanceId,
          id: normalizedSnapshot.id,
        }) as SnapshotRow | undefined;

      if (!inserted) {
        throw new Error(
          `Snapshot could not be read after insertion: ${normalizedSnapshot.id}`,
        );
      }

      return this.toSnapshot(inserted);
    });

    return structuredClone(save.immediate());
  }

  private normalizeHistoricalRecord(
    record: HistoricalRecordInput,
  ): HistoricalRecordInput & {
    readonly causedBy: NonNullable<HistoricalRecordInput["causedBy"]>;
  } {
    if (!isHistoricalRecordInput(record)) {
      throw new InvalidHistoricalRecordError(
        "Invalid historical record input.",
      );
    }

    return {
      ...structuredClone(record),
      causedBy: structuredClone(record.causedBy ?? []),
    };
  }

  private appendHistoricalRecordInTransaction(
    normalizedRecord: HistoricalRecordInput & {
      readonly causedBy: NonNullable<HistoricalRecordInput["causedBy"]>;
    },
  ): CommittedHistoricalRecord {
    const instance = this.database
      .prepare(
        `SELECT id
         FROM environmental_instances
         WHERE id = ?`,
      )
      .get(normalizedRecord.instanceId);

    if (!instance) {
      throw new RepositoryInstanceNotFoundError(normalizedRecord.instanceId);
    }

    const existing = this.database
      .prepare(
        `SELECT
          id,
          instance_id,
          sequence,
          simulated_time_seconds,
          recorded_at,
          type,
          payload_json,
          caused_by_json
        FROM historical_records
        WHERE instance_id = @instanceId
          AND id = @id`,
      )
      .get({
        instanceId: normalizedRecord.instanceId,
        id: normalizedRecord.id,
      }) as HistoricalRecordRow | undefined;

    if (existing) {
      const committed = this.toCommittedHistoricalRecord(existing);

      const expectedCommittedRecord = {
        ...normalizedRecord,
        sequence: committed.sequence,
        causedBy: normalizedRecord.causedBy ?? [],
      };

      if (!isDeepStrictEqual(committed, expectedCommittedRecord)) {
        throw new HistoricalRecordConflictError(
          normalizedRecord.instanceId,
          normalizedRecord.id,
        );
      }

      return committed;
    }

    this.database
      .prepare(
        `INSERT INTO instance_history_counters (
          instance_id,
          last_sequence
        )
        VALUES (?, 0)
        ON CONFLICT(instance_id) DO NOTHING`,
      )
      .run(normalizedRecord.instanceId);

    const counter = this.database
      .prepare(
        `SELECT last_sequence
         FROM instance_history_counters
         WHERE instance_id = ?`,
      )
      .get(normalizedRecord.instanceId) as
      { last_sequence: number } | undefined;

    if (
      !counter ||
      !Number.isSafeInteger(counter.last_sequence) ||
      counter.last_sequence < 0
    ) {
      throw new InvalidHistoryCommitError(
        `Invalid history sequence counter for instance: ${normalizedRecord.instanceId}`,
      );
    }

    const sequence = counter.last_sequence + 1;

    if (!Number.isSafeInteger(sequence)) {
      throw new InvalidHistoryCommitError(
        `Historical record sequence overflow for instance: ${normalizedRecord.instanceId}`,
      );
    }

    const committed: CommittedHistoricalRecord = {
      ...normalizedRecord,
      sequence,
    } as CommittedHistoricalRecord;

    this.database
      .prepare(
        `INSERT INTO historical_records (
          id,
          instance_id,
          sequence,
          simulated_time_seconds,
          recorded_at,
          type,
          payload_json,
          caused_by_json
        ) VALUES (
          @id,
          @instanceId,
          @sequence,
          @simulatedTimeSeconds,
          @recordedAt,
          @type,
          @payloadJson,
          @causedByJson
        )`,
      )
      .run({
        id: committed.id,
        instanceId: committed.instanceId,
        sequence: committed.sequence,
        simulatedTimeSeconds: committed.simulatedTimeSeconds,
        recordedAt: committed.recordedAt,
        type: committed.type,
        payloadJson: this.serializeJson(
          committed.payload,
          `historical record payload: ${committed.id}`,
        ),
        causedByJson: this.serializeJson(
          committed.causedBy,
          `historical record causal references: ${committed.id}`,
        ),
      });

    this.database
      .prepare(
        `UPDATE instance_history_counters
         SET last_sequence = ?
         WHERE instance_id = ?`,
      )
      .run(sequence, normalizedRecord.instanceId);

    return structuredClone(committed);
  }

  private toRow(instance: EnvironmentalInstance) {
    return {
      id: instance.id,
      environmentId: instance.environmentId,
      createdAt: instance.createdAt,
      updatedAt: instance.updatedAt,
      revision: instance.revision,
      status: instance.status,
      retiredAt: instance.retiredAt,
      simulatedAt: instance.simulatedAt,
      simulatedTimeSeconds: instance.simulatedTimeSeconds,
      timeRate: instance.timeRate,
      paused: instance.paused ? 1 : 0,
      lastAdvancedAt: instance.lastAdvancedAt,
      conditionsJson: JSON.stringify(instance.conditions),
    };
  }

  private toInstance(row: InstanceRow): EnvironmentalInstance {
    let conditions: unknown;

    try {
      conditions = JSON.parse(row.conditions_json);
    } catch {
      throw new Error(
        `Invalid conditions JSON for environmental instance: ${row.id}`,
      );
    }

    const instance: EnvironmentalInstance = {
      id: row.id,
      environmentId: row.environment_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      revision: row.revision,
      status: row.status,
      retiredAt: row.retired_at,
      simulatedAt: row.simulated_at,
      simulatedTimeSeconds: row.simulated_time_seconds,
      timeRate: row.time_rate,
      paused: row.paused === 1,
      lastAdvancedAt: row.last_advanced_at,
      conditions: conditions as EnvironmentalInstance["conditions"],
    };

    this.validateInstance(instance);

    if (row.paused !== 0 && row.paused !== 1) {
      throw new Error(
        `Invalid paused value for environmental instance: ${row.id}`,
      );
    }

    return instance;
  }

  private validateInstance(instance: EnvironmentalInstance): void {
    if (!isEnvironmentalInstance(instance)) {
      throw new Error("Invalid environmental instance.");
    }
  }

  private serializeJson(value: unknown, description: string): string {
    let serialized: string | undefined;

    try {
      serialized = JSON.stringify(value);
    } catch {
      throw new Error(`Unable to serialize ${description}.`);
    }

    if (serialized === undefined) {
      throw new Error(`Unable to serialize ${description}.`);
    }

    return serialized;
  }

  private parseJson(value: string, description: string): unknown {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      throw new Error(`Invalid JSON for ${description}.`);
    }
  }

  private toCommittedHistoricalRecord(
    row: HistoricalRecordRow,
  ): CommittedHistoricalRecord {
    const payload = this.parseJson(
      row.payload_json,
      `historical record payload: ${row.id}`,
    );

    const causedBy = this.parseJson(
      row.caused_by_json,
      `historical record causal references: ${row.id}`,
    );

    const record = {
      id: row.id,
      instanceId: row.instance_id,
      simulatedTimeSeconds: row.simulated_time_seconds,
      recordedAt: row.recorded_at,
      type: row.type,
      payload,
      causedBy,
      sequence: row.sequence,
    };

    if (!isCommittedHistoricalRecord(record)) {
      throw new InvalidHistoricalRecordError(
        `Invalid persisted historical record: ${row.id}`,
      );
    }

    return structuredClone(record);
  }

  private toSnapshot(row: SnapshotRow): EnvironmentalInstanceSnapshot {
    const state = this.parseJson(row.state_json, `snapshot state: ${row.id}`);

    const snapshot = {
      id: row.id,
      instanceId: row.instance_id,
      simulatedTimeSeconds: row.simulated_time_seconds,
      historySequence: row.history_sequence,
      capturedAt: row.captured_at,
      state,
    };

    if (!isEnvironmentalInstanceSnapshot(snapshot)) {
      throw new InvalidSnapshotError(`Invalid persisted snapshot: ${row.id}`);
    }

    return structuredClone(snapshot);
  }
}

interface InstanceRow {
  id: string;
  environment_id: string;
  created_at: string;
  updated_at: string;
  revision: number;
  status: "active" | "retired";
  retired_at: string | null;
  simulated_at: string;
  simulated_time_seconds: number;
  time_rate: number;
  paused: number;
  last_advanced_at: string;
  conditions_json: string;
}

interface HistoricalRecordRow {
  id: string;
  instance_id: string;
  sequence: number;
  simulated_time_seconds: number;
  recorded_at: string;
  type: CommittedHistoricalRecord["type"];
  payload_json: string;
  caused_by_json: string;
}

interface SnapshotRow {
  id: string;
  instance_id: string;
  simulated_time_seconds: number;
  history_sequence: number;
  captured_at: string;
  state_json: string;
}
