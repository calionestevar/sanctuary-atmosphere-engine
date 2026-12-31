/** Renderer-independent environmental domain types. */
export type WeatherCondition =
  "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";

export type EnvironmentalInstanceStatus = "active" | "retired";

export interface EnvironmentDefinition {
  id: string;
  name: string;
  description: string;
  schemaVersion: 1;
}

export interface EnvironmentalConditions {
  /** Minutes after local midnight in the instance's simulated day. */
  timeOfDayMinutes: number;
  weather: WeatherCondition;
  /** Wind speed in meters per second (m/s). */
  wind: number;
  /** Temperature in degrees Celsius. */
  temperatureCelsius: number;
}

export interface EnvironmentalEventOccurrence<
  TType extends string = string,
  TData = Readonly<Record<string, unknown>>,
> {
  /** Unique identity of this occurrence. */
  readonly id: string;

  /** Identifies the kind of occurrence. */
  readonly type: TType;

  /** Absolute position on the owning instance's simulated timeline. */
  readonly occurredAtSimulatedTimeSeconds: number;

  /** Optional identity connecting related occurrences. */
  readonly phenomenonId?: string;

  /** Event-specific data. */
  readonly data: TData;
}

export interface EnvironmentalInstance {
  id: string;
  environmentId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  status: EnvironmentalInstanceStatus;

  /** Real-world timestamp when the instance was retired; null while active. */
  retiredAt: string | null;

  /**
   * Real-world timestamp when the simulated-time state was last updated.
   */
  simulatedAt: string;

  /**
   * Accumulated simulated seconds since this instance's
   * simulated timeline epoch.
   */
  simulatedTimeSeconds: number;

  /** Simulated seconds per real second. 1 = real time, 60 = 60x. */
  timeRate: number;

  /** Whether simulation time is intentionally paused. */
  paused: boolean;

  /** Real-world timestamp used to calculate elapsed time. */
  lastAdvancedAt: string;

  conditions: EnvironmentalConditions;
}

export type {
  AuthoritativeStateChangePayload,
  CommittedHistoricalRecord,
  DeepReadonly,
  EnvironmentalInstanceSnapshot,
  ExternalObservationPayload,
  GeneratedOccurrencePayload,
  HistoricalRecordInput,
  HistoricalRecordReference,
  HistoricalRecordType,
  JsonObject,
  JsonPrimitive,
  JsonValue,
  LifecycleOperationPayload,
  SimulationDecisionPayload,
} from "./history.js";

export {
  isCommittedHistoricalRecord,
  isEnvironmentalConditions,
  isEnvironmentalEventOccurrence,
  isEnvironmentalInstance,
  isEnvironmentalInstanceSnapshot,
  isHistoricalRecordInput,
  isHistoricalRecordReference,
  isJsonObject,
  isJsonValue,
} from "./validation.js";
