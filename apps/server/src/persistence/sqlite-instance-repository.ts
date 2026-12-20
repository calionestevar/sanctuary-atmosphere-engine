import {
  isEnvironmentalConditions,
  type EnvironmentalInstance,
} from "@sanctuary/environment-models";
import type { EnvironmentalInstanceRepository } from "@sanctuary/instance-manager";
import type { SqliteConnection } from "./sqlite-database.js";

/**
 * SQLite-backed persistence for environmental instances.
 *
 * The shared SqliteDatabase owns connection initialization, migrations,
 * and shutdown. Simulation behavior remains the responsibility
 * of InstanceManager.
 */
export class SqliteInstanceRepository implements EnvironmentalInstanceRepository {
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
      throw new Error(
        `Environmental instance not found in SQLite repository: ${instance.id}`,
      );
    }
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
    if (!instance.id.trim() || !instance.environmentId.trim()) {
      throw new Error("Environmental instance IDs must not be empty.");
    }

    if (!Number.isSafeInteger(instance.revision) || instance.revision < 0) {
      throw new Error(
        `Invalid revision for environmental instance: ${instance.id}`,
      );
    }

    if (!Number.isFinite(instance.timeRate) || instance.timeRate <= 0) {
      throw new Error(
        `Invalid time rate for environmental instance: ${instance.id}`,
      );
    }

    if (
      !Number.isFinite(instance.simulatedTimeSeconds) ||
      instance.simulatedTimeSeconds < 0
    ) {
      throw new Error(
        `Invalid simulated time for environmental instance: ${instance.id}`,
      );
    }

    if (instance.status !== "active" && instance.status !== "retired") {
      throw new Error(
        `Invalid status for environmental instance: ${instance.id}`,
      );
    }

    if (
      (instance.status === "active" && instance.retiredAt !== null) ||
      (instance.status === "retired" && instance.retiredAt === null)
    ) {
      throw new Error(
        `Inconsistent retirement state for environmental instance: ${instance.id}`,
      );
    }

    const timestamps = [
      instance.createdAt,
      instance.updatedAt,
      instance.simulatedAt,
      instance.lastAdvancedAt,
      ...(instance.retiredAt === null ? [] : [instance.retiredAt]),
    ];

    if (
      timestamps.some(
        (timestamp) =>
          !timestamp.trim() || !Number.isFinite(Date.parse(timestamp)),
      )
    ) {
      throw new Error(
        `Invalid timestamp for environmental instance: ${instance.id}`,
      );
    }

    if (!isEnvironmentalConditions(instance.conditions)) {
      throw new Error(
        `Invalid environmental conditions for instance: ${instance.id}`,
      );
    }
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
