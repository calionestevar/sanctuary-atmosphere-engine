import type { EnvironmentalInstance } from "@sanctuary/environment-models";
import { InstanceManager } from "@sanctuary/instance-manager";
import type {
  Zone,
  ZoneAssignment,
  ZoneAssignmentResolution,
} from "./zone-models.js";
import type { ZoneRepository } from "./zone-repository.js";

export class ZoneNotFoundError extends Error {
  constructor(id: string) {
    super(`Zone not found: ${id}`);
    this.name = "ZoneNotFoundError";
  }
}

export class DuplicateZoneError extends Error {
  constructor(id: string) {
    super(`Zone already exists: ${id}`);
    this.name = "DuplicateZoneError";
  }
}

export class InvalidZoneAssignmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidZoneAssignmentError";
  }
}

export class ZoneManager {
  private zones = new Map<string, Zone>();
  private assignments = new Map<string, ZoneAssignment>();
  private initialized = false;
  private operationQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly repository: ZoneRepository,
    private readonly instanceManager: InstanceManager,
  ) {}

  async initialize(): Promise<void> {
    return this.runExclusive(async () => {
      if (this.initialized) {
        throw new Error("ZoneManager has already been initialized.");
      }

      try {
        const [zones, assignments] = await Promise.all([
          this.repository.loadZones(),
          this.repository.loadAssignments(),
        ]);

        for (const zone of zones) {
          if (this.zones.has(zone.id)) {
            throw new DuplicateZoneError(zone.id);
          }

          this.zones.set(zone.id, structuredClone(zone));
        }

        for (const assignment of assignments) {
          if (this.assignments.has(assignment.id)) {
            throw new InvalidZoneAssignmentError(
              `Duplicate assignment ID: ${assignment.id}`,
            );
          }

          this.assignments.set(assignment.id, structuredClone(assignment));
        }

        this.validateRestoredAssignments();
        this.initialized = true;
      } catch (error) {
        this.zones.clear();
        this.assignments.clear();
        this.initialized = false;
        throw error;
      }
    });
  }

  async createZone(id: string, name: string, now = Date.now()): Promise<Zone> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      if (this.zones.has(id)) {
        throw new DuplicateZoneError(id);
      }

      const timestamp = new Date(now).toISOString();

      const zone: Zone = {
        id,
        name,
        createdAt: timestamp,
        updatedAt: timestamp,
        revision: 0,
      };

      await this.repository.createZone(zone);
      this.zones.set(id, zone);

      return structuredClone(zone);
    });
  }

  async getZone(id: string): Promise<Zone | undefined> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      const zone = this.zones.get(id);
      return zone ? structuredClone(zone) : undefined;
    });
  }

  async listZones(): Promise<Zone[]> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      return [...this.zones.values()].map((zone) => structuredClone(zone));
    });
  }

  async setPersistentAssignment(
    zoneId: string,
    instanceId: string | null,
    now = Date.now(),
  ): Promise<ZoneAssignment | null> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      this.getZoneOrThrow(zoneId);

      if (instanceId !== null) {
        await this.requireActiveInstance(instanceId);
      }

      const timestamp = new Date(now).toISOString();

      const assignment: ZoneAssignment | null =
        instanceId === null
          ? null
          : {
              id: crypto.randomUUID(),
              zoneId,
              instanceId,
              kind: "persistent",
              status: "active",
              activationOrder: null,
              createdAt: timestamp,
              endedAt: null,
            };

      await this.repository.setPersistentAssignment(
        zoneId,
        assignment,
        timestamp,
      );

      for (const [id, existing] of this.assignments) {
        if (
          existing.zoneId === zoneId &&
          existing.kind === "persistent" &&
          existing.status === "active"
        ) {
          this.assignments.set(id, {
            ...existing,
            status: "ended",
            endedAt: timestamp,
          });
        }
      }

      if (assignment) {
        this.assignments.set(assignment.id, assignment);
      }

      return assignment ? structuredClone(assignment) : null;
    });
  }

  async activateTemporaryAssignment(
    zoneId: string,
    instanceId: string,
    now = Date.now(),
  ): Promise<ZoneAssignment> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      this.getZoneOrThrow(zoneId);
      await this.requireActiveInstance(instanceId);

      const timestamp = new Date(now).toISOString();

      const assignment = await this.repository.activateTemporaryAssignment({
        id: crypto.randomUUID(),
        zoneId,
        instanceId,
        kind: "temporary",
        status: "active",
        createdAt: timestamp,
        endedAt: null,
      });

      this.assignments.set(assignment.id, structuredClone(assignment));

      return structuredClone(assignment);
    });
  }

  async endTemporaryAssignment(
    zoneId: string,
    assignmentId: string,
    now = Date.now(),
  ): Promise<void> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      this.getZoneOrThrow(zoneId);

      const assignment = this.assignments.get(assignmentId);

      if (
        !assignment ||
        assignment.zoneId !== zoneId ||
        assignment.kind !== "temporary" ||
        assignment.status !== "active"
      ) {
        throw new InvalidZoneAssignmentError(
          `Active temporary assignment not found: ${assignmentId}`,
        );
      }

      const timestamp = new Date(now).toISOString();

      await this.repository.endTemporaryAssignment(
        zoneId,
        assignmentId,
        timestamp,
      );

      this.assignments.set(assignmentId, {
        ...assignment,
        status: "ended",
        endedAt: timestamp,
      });
    });
  }

  async resolveAssignment(zoneId: string): Promise<ZoneAssignmentResolution> {
    return this.runExclusive(async () => {
      this.ensureInitialized();

      this.getZoneOrThrow(zoneId);

      const zoneAssignments = [...this.assignments.values()].filter(
        (assignment) => assignment.zoneId === zoneId,
      );

      const persistentAssignment =
        zoneAssignments.find(
          (assignment) =>
            assignment.kind === "persistent" && assignment.status === "active",
        ) ?? null;

      const temporaryAssignments = zoneAssignments
        .filter(
          (assignment) =>
            assignment.kind === "temporary" && assignment.status === "active",
        )
        .sort((a, b) => (a.activationOrder ?? 0) - (b.activationOrder ?? 0));

      const effectiveAssignment =
        temporaryAssignments.at(-1) ?? persistentAssignment;

      const availability = effectiveAssignment
        ? (await this.isInstanceAvailable(effectiveAssignment.instanceId))
          ? "available"
          : "unavailable"
        : "unassigned";

      return {
        zoneId,
        persistentAssignment: persistentAssignment
          ? structuredClone(persistentAssignment)
          : null,
        temporaryAssignments: structuredClone(temporaryAssignments),
        effectiveAssignment: effectiveAssignment
          ? structuredClone(effectiveAssignment)
          : null,
        availability,
      };
    });
  }

  private async requireActiveInstance(
    id: string,
  ): Promise<EnvironmentalInstance> {
    const instance = await this.instanceManager.getInstance(id);

    if (!instance) {
      throw new InvalidZoneAssignmentError(
        `Environmental instance does not exist: ${id}`,
      );
    }

    if (instance.status !== "active") {
      throw new InvalidZoneAssignmentError(
        `Environmental instance is retired: ${id}`,
      );
    }

    return instance;
  }

  private async isInstanceAvailable(id: string): Promise<boolean> {
    const instance = await this.instanceManager.getInstance(id);
    return instance?.status === "active";
  }

  private validateRestoredAssignments(): void {
    const activePersistentByZone = new Map<string, number>();
    const temporaryOrdersByZone = new Map<string, Set<number>>();

    for (const assignment of this.assignments.values()) {
      if (
        !assignment.id ||
        !assignment.zoneId ||
        !assignment.instanceId ||
        !this.zones.has(assignment.zoneId)
      ) {
        throw new InvalidZoneAssignmentError(
          `Assignment ${assignment.id} contains invalid identifiers or references an unknown zone.`,
        );
      }

      if (assignment.kind !== "persistent" && assignment.kind !== "temporary") {
        throw new InvalidZoneAssignmentError(
          `Assignment ${assignment.id} has an invalid kind.`,
        );
      }

      if (assignment.status !== "active" && assignment.status !== "ended") {
        throw new InvalidZoneAssignmentError(
          `Assignment ${assignment.id} has an invalid status.`,
        );
      }

      if (!Number.isFinite(Date.parse(assignment.createdAt))) {
        throw new InvalidZoneAssignmentError(
          `Assignment ${assignment.id} has an invalid creation timestamp.`,
        );
      }

      if (assignment.status === "active" && assignment.endedAt !== null) {
        throw new InvalidZoneAssignmentError(
          `Active assignment ${assignment.id} must not have an end timestamp.`,
        );
      }

      if (
        assignment.status === "ended" &&
        (assignment.endedAt === null ||
          !Number.isFinite(Date.parse(assignment.endedAt)))
      ) {
        throw new InvalidZoneAssignmentError(
          `Ended assignment ${assignment.id} must have a valid end timestamp.`,
        );
      }

      if (assignment.kind === "persistent") {
        if (assignment.activationOrder !== null) {
          throw new InvalidZoneAssignmentError(
            `Persistent assignment ${assignment.id} must not have an activation order.`,
          );
        }

        if (assignment.status === "active") {
          const count =
            (activePersistentByZone.get(assignment.zoneId) ?? 0) + 1;

          activePersistentByZone.set(assignment.zoneId, count);

          if (count > 1) {
            throw new InvalidZoneAssignmentError(
              `Zone ${assignment.zoneId} has multiple active persistent assignments.`,
            );
          }
        }

        continue;
      }

      const order = assignment.activationOrder;

      if (!Number.isSafeInteger(order) || (order ?? 0) <= 0) {
        throw new InvalidZoneAssignmentError(
          `Temporary assignment ${assignment.id} has an invalid activation order.`,
        );
      }

      let orders = temporaryOrdersByZone.get(assignment.zoneId);

      if (!orders) {
        orders = new Set<number>();
        temporaryOrdersByZone.set(assignment.zoneId, orders);
      }

      if (orders.has(order as number)) {
        throw new InvalidZoneAssignmentError(
          `Zone ${assignment.zoneId} has duplicate temporary activation order ${order}.`,
        );
      }

      orders.add(order as number);
    }
  }

  private getZoneOrThrow(id: string): Zone {
    const zone = this.zones.get(id);

    if (!zone) {
      throw new ZoneNotFoundError(id);
    }

    return zone;
  }

  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        "ZoneManager must be initialized before use. Call initialize() first.",
      );
    }
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationQueue.then(operation);

    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );

    return result;
  }
}
