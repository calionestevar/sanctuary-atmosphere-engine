import type { Zone, ZoneAssignment } from "./zone-models.js";

export interface ZoneRepository {
  /**
   * Loads all persisted zones.
   */
  loadZones(): Promise<Zone[]>;

  /**
   * Loads all persisted assignment records, including ended assignments.
   */
  loadAssignments(): Promise<ZoneAssignment[]>;

  /**
   * Persists a new zone.
   * Rejects duplicate zone IDs.
   */
  createZone(zone: Zone): Promise<void>;

  /**
   * Changes or clears a zone's persistent assignment.
   *
   * When assignment is provided, the repository must atomically:
   * - End the existing active persistent assignment, if one exists.
   * - Persist the new persistent assignment.
   *
   * When assignment is null, it must atomically end the existing
   * active persistent assignment without creating a replacement.
   *
   * Historical assignment records must be preserved.
   */
  setPersistentAssignment(
    zoneId: string,
    assignment: ZoneAssignment | null,
    changedAt: string,
  ): Promise<void>;

  /**
   * Activates a temporary replacement.
   *
   * The repository must allocate and persist the next activationOrder
   * for this zone atomically with creating the assignment.
   *
   * The activation order must increase across all historical temporary
   * assignments for the zone, including ended assignments.
   *
   * Returns the persisted assignment, including its allocated order.
   */
  activateTemporaryAssignment(
    assignment: Omit<ZoneAssignment, "activationOrder">,
  ): Promise<ZoneAssignment>;

  /**
   * Ends an active temporary replacement without deleting its record.
   * Rejects assignments that do not belong to the specified zone or
   * are not currently active temporary assignments.
   */
  endTemporaryAssignment(
    zoneId: string,
    assignmentId: string,
    endedAt: string,
  ): Promise<void>;
}
