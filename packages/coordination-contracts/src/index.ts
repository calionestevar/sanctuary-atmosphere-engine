/** Shared, transport-neutral message contracts for Sanctuary services and clients. */
export type MessageKind = "command" | "event" | "state" | "query" | "response";

export interface MessageEnvelope<TKind extends MessageKind, TPayload> {
  protocolVersion: 1;
  messageId: string;
  kind: TKind;
  type: string;
  occurredAt: string;
  source: string;
  correlationId?: string;
  payload: TPayload;
}

export interface ZoneAssignment {
  zoneId: string;
  instanceId: string;
}

export interface InstanceSnapshot {
  instanceId: string;
  environmentId: string;
  revision: number;
  simulatedAt: string;
  simulatedTimeSeconds: number;

  /** Simulation speed relative to real time. 1 = real time, 60 = 60x. */
  timeRate: number;

  /** Whether the instance's simulation clock is paused. */
  paused: boolean;

  conditions: {
    timeOfDayMinutes: number;
    weather: "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";
    /** Wind speed in meters per second (m/s). */
    wind: number;
    temperatureCelsius: number;
  };
}

export type ZoneAssignmentAvailability =
  "available" | "unavailable" | "unassigned";

export type ServerMessage =
  | MessageEnvelope<"state", InstanceSnapshot>
  | MessageEnvelope<
      "event",
      | {
          event: "connected";
          zoneId: string;
        }
      | {
          event: "assignment-status" | "assignment-changed";
          zoneId: string;
          availability: ZoneAssignmentAvailability;
          instanceId?: string;
          assignmentKind?: "persistent" | "temporary";
        }
      | {
          event: "connection-rejected";
          zoneId?: string;
          reason: string;
        }
    >
  | MessageEnvelope<
      "response",
      {
        requestId: string;
        ok: boolean;
        error?: string;
      }
    >;
