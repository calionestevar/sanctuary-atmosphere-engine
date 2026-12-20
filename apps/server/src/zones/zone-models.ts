export interface Zone {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
}

export type ZoneAssignmentKind = "persistent" | "temporary";

export type ZoneAssignmentStatus = "active" | "ended";

export interface ZoneAssignment {
  id: string;
  zoneId: string;
  instanceId: string;
  kind: ZoneAssignmentKind;
  status: ZoneAssignmentStatus;

  /**
   * Monotonically increasing order within a zone.
   * Used to determine precedence among temporary replacements.
   * Persistent assignments use null.
   */
  activationOrder: number | null;

  createdAt: string;
  endedAt: string | null;
}

export type ZoneAssignmentAvailability =
  "available" | "unavailable" | "unassigned";

export interface ZoneAssignmentResolution {
  zoneId: string;

  /** The current persistent assignment, if one exists. */
  persistentAssignment: ZoneAssignment | null;

  /** Active temporary replacements, ordered oldest to newest. */
  temporaryAssignments: ZoneAssignment[];

  /** The assignment currently taking precedence, if one exists. */
  effectiveAssignment: ZoneAssignment | null;

  /**
   * Availability of the effective assignment.
   * An unavailable assignment remains in place; it is not silently
   * replaced by an older assignment.
   */
  availability: ZoneAssignmentAvailability;
}
