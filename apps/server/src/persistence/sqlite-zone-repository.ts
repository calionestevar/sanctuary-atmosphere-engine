import type { Zone, ZoneAssignment } from "../zones/zone-models.js";
import type { ZoneRepository } from "../zones/zone-repository.js";
import type { SqliteConnection } from "./sqlite-database.js";

/**
 * SQLite-backed persistence for zones and their assignment history.
 *
 * SqliteDatabase owns the shared connection and schema migrations.
 * ZoneManager owns assignment semantics and instance availability.
 */
export class SqliteZoneRepository implements ZoneRepository {
  constructor(private readonly database: SqliteConnection) {}

  async loadZones(): Promise<Zone[]> {
    const rows = this.database
      .prepare(
        `SELECT id, name, created_at, updated_at, revision
        FROM zones
        ORDER BY created_at, id`,
      )
      .all() as ZoneRow[];

    return rows.map((row) => this.toZone(row));
  }

  async loadAssignments(): Promise<ZoneAssignment[]> {
    const rows = this.database
      .prepare(
        `SELECT
          id,
          zone_id,
          instance_id,
          kind,
          status,
          activation_order,
          created_at,
          ended_at
        FROM zone_assignments
        ORDER BY zone_id, kind, activation_order, created_at, id`,
      )
      .all() as AssignmentRow[];

    return rows.map((row) => this.toAssignment(row));
  }

  async createZone(zone: Zone): Promise<void> {
    this.validateZone(zone);

    this.database
      .prepare(
        `INSERT INTO zones (
          id,
          name,
          created_at,
          updated_at,
          revision
        ) VALUES (
          @id,
          @name,
          @createdAt,
          @updatedAt,
          @revision
        )`,
      )
      .run(zone);
  }

  async setPersistentAssignment(
    zoneId: string,
    assignment: ZoneAssignment | null,
    changedAt: string,
  ): Promise<void> {
    if (!zoneId.trim() || !this.isValidTimestamp(changedAt)) {
      throw new Error("Invalid persistent assignment change.");
    }

    if (assignment !== null) {
      this.validateAssignment(assignment);

      if (
        assignment.zoneId !== zoneId ||
        assignment.kind !== "persistent" ||
        assignment.status !== "active" ||
        assignment.activationOrder !== null ||
        assignment.endedAt !== null
      ) {
        throw new Error("Invalid persistent assignment record.");
      }
    }

    const update = this.database.transaction(() => {
      this.database
        .prepare(
          `UPDATE zone_assignments
          SET status = 'ended', ended_at = ?
          WHERE zone_id = ?
            AND kind = 'persistent'
            AND status = 'active'`,
        )
        .run(changedAt, zoneId);

      if (assignment !== null) {
        this.insertAssignment(assignment);
      }
    });

    update.immediate();
  }

  async activateTemporaryAssignment(
    assignment: Omit<ZoneAssignment, "activationOrder">,
  ): Promise<ZoneAssignment> {
    this.validateAssignment({
      ...assignment,
      activationOrder: 1,
    });

    if (
      assignment.kind !== "temporary" ||
      assignment.status !== "active" ||
      assignment.endedAt !== null
    ) {
      throw new Error("Invalid temporary assignment record.");
    }

    const activate = this.database.transaction(() => {
      const result = this.database
        .prepare(
          `SELECT COALESCE(MAX(activation_order), 0) + 1 AS next_order
          FROM zone_assignments
          WHERE zone_id = ? AND kind = 'temporary'`,
        )
        .get(assignment.zoneId) as { next_order: number };

      const activationOrder = result.next_order;

      if (!Number.isSafeInteger(activationOrder) || activationOrder <= 0) {
        throw new Error(
          `Invalid temporary assignment activation order for zone: ${assignment.zoneId}`,
        );
      }

      const createdAssignment: ZoneAssignment = {
        ...assignment,
        activationOrder,
      };

      this.insertAssignment(createdAssignment);

      return createdAssignment;
    });

    return activate.immediate();
  }

  async endTemporaryAssignment(
    zoneId: string,
    assignmentId: string,
    endedAt: string,
  ): Promise<void> {
    if (
      !zoneId.trim() ||
      !assignmentId.trim() ||
      !this.isValidTimestamp(endedAt)
    ) {
      throw new Error("Invalid temporary assignment termination.");
    }

    const result = this.database
      .prepare(
        `UPDATE zone_assignments
        SET status = 'ended', ended_at = @endedAt
        WHERE id = @assignmentId
          AND zone_id = @zoneId
          AND kind = 'temporary'
          AND status = 'active'`,
      )
      .run({ zoneId, assignmentId, endedAt });

    if (result.changes !== 1) {
      throw new Error(
        `Active temporary assignment not found for zone ${zoneId}: ${assignmentId}`,
      );
    }
  }

  private insertAssignment(assignment: ZoneAssignment): void {
    this.database
      .prepare(
        `INSERT INTO zone_assignments (
          id,
          zone_id,
          instance_id,
          kind,
          status,
          activation_order,
          created_at,
          ended_at
        ) VALUES (
          @id,
          @zoneId,
          @instanceId,
          @kind,
          @status,
          @activationOrder,
          @createdAt,
          @endedAt
        )`,
      )
      .run({
        id: assignment.id,
        zoneId: assignment.zoneId,
        instanceId: assignment.instanceId,
        kind: assignment.kind,
        status: assignment.status,
        activationOrder: assignment.activationOrder,
        createdAt: assignment.createdAt,
        endedAt: assignment.endedAt,
      });
  }

  private toZone(row: ZoneRow): Zone {
    const zone: Zone = {
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      revision: row.revision,
    };

    this.validateZone(zone);

    return zone;
  }

  private toAssignment(row: AssignmentRow): ZoneAssignment {
    const assignment: ZoneAssignment = {
      id: row.id,
      zoneId: row.zone_id,
      instanceId: row.instance_id,
      kind: row.kind,
      status: row.status,
      activationOrder: row.activation_order,
      createdAt: row.created_at,
      endedAt: row.ended_at,
    };

    this.validateAssignment(assignment);

    return assignment;
  }

  private validateZone(zone: Zone): void {
    if (
      !zone.id.trim() ||
      !zone.name.trim() ||
      !this.isValidTimestamp(zone.createdAt) ||
      !this.isValidTimestamp(zone.updatedAt) ||
      !Number.isSafeInteger(zone.revision) ||
      zone.revision < 0
    ) {
      throw new Error(`Invalid zone record: ${zone.id}`);
    }
  }

  private validateAssignment(assignment: ZoneAssignment): void {
    if (
      !assignment.id.trim() ||
      !assignment.zoneId.trim() ||
      !assignment.instanceId.trim() ||
      !this.isValidTimestamp(assignment.createdAt)
    ) {
      throw new Error(`Invalid zone assignment record: ${assignment.id}`);
    }

    if (assignment.kind !== "persistent" && assignment.kind !== "temporary") {
      throw new Error(`Invalid assignment kind: ${assignment.id}`);
    }

    if (assignment.status !== "active" && assignment.status !== "ended") {
      throw new Error(`Invalid assignment status: ${assignment.id}`);
    }

    if (
      (assignment.status === "active" && assignment.endedAt !== null) ||
      (assignment.status === "ended" &&
        (assignment.endedAt === null ||
          !this.isValidTimestamp(assignment.endedAt)))
    ) {
      throw new Error(`Invalid assignment termination state: ${assignment.id}`);
    }

    if (
      (assignment.kind === "persistent" &&
        assignment.activationOrder !== null) ||
      (assignment.kind === "temporary" &&
        (!Number.isSafeInteger(assignment.activationOrder) ||
          assignment.activationOrder === null ||
          assignment.activationOrder <= 0))
    ) {
      throw new Error(`Invalid assignment activation order: ${assignment.id}`);
    }
  }

  private isValidTimestamp(value: string): boolean {
    return value.trim().length > 0 && Number.isFinite(Date.parse(value));
  }
}

interface ZoneRow {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  revision: number;
}

interface AssignmentRow {
  id: string;
  zone_id: string;
  instance_id: string;
  kind: "persistent" | "temporary";
  status: "active" | "ended";
  activation_order: number | null;
  created_at: string;
  ended_at: string | null;
}
