import type { EnvironmentalInstance } from "./index.js";

/**
 * JSON-compatible values suitable for durable historical payloads.
 *
 * Runtime validation must additionally reject non-finite numbers,
 * circular references, and values unsupported by JSON serialization.
 */
export type JsonPrimitive = string | number | boolean | null;

export type JsonValue =
  JsonPrimitive | readonly JsonValue[] | { readonly [key: string]: JsonValue };

export interface JsonObject {
  readonly [key: string]: JsonValue;
}

/**
 * Recursively makes an object and its nested properties readonly.
 *
 * EnvironmentalInstance currently contains only data properties,
 * so no special handling for methods or other executable values is needed.
 */
export type DeepReadonly<T> = T extends readonly (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

/**
 * Categories of meaningful historical records.
 */
export type HistoricalRecordType =
  | "external-observation"
  | "simulation-decision"
  | "generated-occurrence"
  | "authoritative-state-change"
  | "lifecycle-operation";

/**
 * A causal reference to another historical record.
 *
 * Including instanceId supports future cross-instance provenance,
 * including branching and convergence.
 */
export interface HistoricalRecordReference {
  readonly instanceId: string;
  readonly recordId: string;
}

/**
 * Shared fields supplied by the operation or orchestration layer.
 *
 * sequence is deliberately absent: it is assigned by the repository
 * when the record is committed.
 */
interface HistoricalRecordInputBase<
  TType extends HistoricalRecordType,
  TPayload,
> {
  readonly id: string;
  readonly instanceId: string;
  readonly simulatedTimeSeconds: number;
  readonly recordedAt: string;
  readonly type: TType;
  readonly payload: TPayload;
  readonly causedBy?: readonly HistoricalRecordReference[];
}

/**
 * Shared fields on a successfully committed historical record.
 */
interface CommittedHistoricalRecordBase<
  TType extends HistoricalRecordType,
  TPayload,
> {
  readonly id: string;
  readonly instanceId: string;
  readonly simulatedTimeSeconds: number;
  readonly recordedAt: string;
  readonly type: TType;
  readonly payload: TPayload;
  readonly causedBy: readonly HistoricalRecordReference[];

  /**
   * Repository-assigned, positive, monotonically increasing sequence
   * within the owning instance.
   */
  readonly sequence: number;
}

export interface ExternalObservationPayload {
  readonly source: string;
  readonly observationType: string;

  /**
   * Timestamp of the external observation, if supplied.
   * This is distinct from recordedAt.
   */
  readonly observedAt: string | null;

  readonly data: JsonObject;
}

export interface SimulationDecisionPayload {
  readonly processId: string;
  readonly outcome: "accepted" | "rejected" | "deferred" | "failed";
  readonly decision: string;
  readonly details: JsonObject;
  readonly configurationVersion?: string;
}

export interface GeneratedOccurrencePayload {
  readonly occurrenceId: string;
  readonly occurrenceType: string;
  readonly data: JsonObject;
}

export interface AuthoritativeStateChangePayload {
  readonly subject: string;
  readonly previousValue: JsonValue;
  readonly resultingValue: JsonValue;
  readonly configurationVersion?: string;
}

export interface LifecycleOperationPayload {
  readonly operation:
    "created" | "retired" | "restored" | "branched" | "converged";
  readonly outcome: "succeeded" | "rejected" | "failed";
  readonly details: JsonObject;
}

/**
 * Caller-submitted historical record.
 *
 * The caller supplies stable identity and provenance. The repository
 * assigns sequence during the atomic commit operation.
 */
export type HistoricalRecordInput =
  | HistoricalRecordInputBase<
      "external-observation",
      ExternalObservationPayload
    >
  | HistoricalRecordInputBase<"simulation-decision", SimulationDecisionPayload>
  | HistoricalRecordInputBase<
      "generated-occurrence",
      GeneratedOccurrencePayload
    >
  | HistoricalRecordInputBase<
      "authoritative-state-change",
      AuthoritativeStateChangePayload
    >
  | HistoricalRecordInputBase<"lifecycle-operation", LifecycleOperationPayload>;

/**
 * Immutable historical record after successful repository commitment.
 *
 * causedBy is normalized to an empty collection when no references
 * were supplied by the caller.
 */
export type CommittedHistoricalRecord =
  | CommittedHistoricalRecordBase<
      "external-observation",
      ExternalObservationPayload
    >
  | CommittedHistoricalRecordBase<
      "simulation-decision",
      SimulationDecisionPayload
    >
  | CommittedHistoricalRecordBase<
      "generated-occurrence",
      GeneratedOccurrencePayload
    >
  | CommittedHistoricalRecordBase<
      "authoritative-state-change",
      AuthoritativeStateChangePayload
    >
  | CommittedHistoricalRecordBase<
      "lifecycle-operation",
      LifecycleOperationPayload
    >;

/**
 * A complete authoritative instance state captured at a history boundary.
 *
 * historySequence identifies the highest committed historical record
 * represented by this snapshot. Zero represents a snapshot taken before
 * any historical records have been committed.
 */
export interface EnvironmentalInstanceSnapshot {
  readonly id: string;
  readonly instanceId: string;
  readonly simulatedTimeSeconds: number;
  readonly historySequence: number;
  readonly capturedAt: string;
  readonly state: DeepReadonly<EnvironmentalInstance>;
}
