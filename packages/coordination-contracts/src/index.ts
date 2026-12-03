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
  conditions: {
    timeOfDayMinutes: number;
    weather: "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";
    wind: number;
    temperatureCelsius: number;
  };
}

export type ServerMessage =
  | MessageEnvelope<"state", InstanceSnapshot>
  | MessageEnvelope<"event", {
      event: "connected" | "assignment-changed";
      zoneId?: string;
      instanceId?: string;
    }>
  | MessageEnvelope<"response", {
      requestId: string;
      ok: boolean;
      error?: string;
    }>;
