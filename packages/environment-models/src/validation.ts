import type {
  AuthoritativeStateChangePayload,
  CommittedHistoricalRecord,
  EnvironmentalInstanceSnapshot,
  ExternalObservationPayload,
  GeneratedOccurrencePayload,
  HistoricalRecordInput,
  HistoricalRecordReference,
  HistoricalRecordType,
  JsonObject,
  JsonValue,
  LifecycleOperationPayload,
  SimulationDecisionPayload,
} from "./history.js";
import type {
  EnvironmentalConditions,
  EnvironmentalEventOccurrence,
  EnvironmentalInstance,
} from "./index.js";

const validWeatherConditions = [
  "clear",
  "cloudy",
  "rain",
  "storm",
  "snow",
  "fog",
] as const;

const validHistoricalRecordTypes = [
  "external-observation",
  "simulation-decision",
  "generated-occurrence",
  "authoritative-state-change",
  "lifecycle-operation",
] as const satisfies readonly HistoricalRecordType[];

const validDecisionOutcomes = [
  "accepted",
  "rejected",
  "deferred",
  "failed",
] as const;

const validLifecycleOperations = [
  "created",
  "retired",
  "restored",
  "branched",
  "converged",
] as const;

const validLifecycleOutcomes = ["succeeded", "rejected", "failed"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  try {
    if (!isRecord(value)) return false;

    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

interface OwnDataProperty {
  readonly exists: boolean;
  readonly valid: boolean;
  readonly value: unknown;
}

/**
 * Reads an own enumerable data property without invoking accessors.
 *
 * Missing properties are distinguishable from invalid properties,
 * allowing optional properties to retain their existing semantics.
 */
function readOwnDataProperty(value: object, key: string): OwnDataProperty {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);

  if (!descriptor) {
    return {
      exists: false,
      valid: true,
      value: undefined,
    };
  }

  if (!descriptor.enumerable || !("value" in descriptor)) {
    return {
      exists: true,
      valid: false,
      value: undefined,
    };
  }

  return {
    exists: true,
    valid: true,
    value: descriptor.value,
  };
}

/**
 * Confirms that an object graph contains only enumerable data properties.
 *
 * Cycles and reflection failures are rejected. This is useful when
 * validating existing domain structures whose validators predate the
 * defensive historical-payload validation boundary.
 */
function hasOnlyDataProperties(
  value: unknown,
  ancestors = new WeakSet<object>(),
): boolean {
  try {
    if (value === null || typeof value !== "object") {
      return true;
    }

    if (ancestors.has(value)) return false;

    ancestors.add(value);

    try {
      for (const key of Reflect.ownKeys(value)) {
        const descriptor = Object.getOwnPropertyDescriptor(value, key);

        if (
          !descriptor ||
          !descriptor.enumerable ||
          !("value" in descriptor) ||
          !hasOnlyDataProperties(descriptor.value, ancestors)
        ) {
          return false;
        }
      }

      return true;
    } finally {
      ancestors.delete(value);
    }
  } catch {
    return false;
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/**
 * Validates an ISO-style UTC timestamp with an explicit Z suffix.
 * Calendar validation is performed without Date.UTC's special handling
 * of numeric years from 0 through 99.
 */
function isValidUtcTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) {
    return false;
  }

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  return day >= 1 && day <= daysInMonth[month - 1]!;
}

function isValidTimestampString(value: unknown): value is string {
  return isNonEmptyString(value) && Number.isFinite(Date.parse(value));
}

/**
 * Checks that a value can be represented safely as JSON data.
 *
 * Only primitives, dense arrays, and plain objects with enumerable
 * data properties are accepted. Accessors are rejected rather than
 * invoked. Cycles are rejected, while repeated non-cyclic references
 * are permitted.
 */
export function isJsonValue(value: unknown): value is JsonValue {
  const ancestors = new WeakSet<object>();

  function visit(candidate: unknown): candidate is JsonValue {
    if (
      candidate === null ||
      typeof candidate === "string" ||
      typeof candidate === "boolean"
    ) {
      return true;
    }

    if (typeof candidate === "number") {
      return Number.isFinite(candidate);
    }

    if (typeof candidate !== "object") {
      return false;
    }

    if (ancestors.has(candidate)) {
      return false;
    }

    ancestors.add(candidate);

    try {
      if (Array.isArray(candidate)) {
        const keys = Reflect.ownKeys(candidate);

        // A normal dense array has one own key per element plus "length".
        if (keys.length !== candidate.length + 1) {
          return false;
        }

        for (let index = 0; index < candidate.length; index += 1) {
          const descriptor = Object.getOwnPropertyDescriptor(
            candidate,
            String(index),
          );

          if (
            !descriptor ||
            !descriptor.enumerable ||
            !("value" in descriptor) ||
            !visit(descriptor.value)
          ) {
            return false;
          }
        }

        return keys.every(
          (key) =>
            key === "length" ||
            (typeof key === "string" &&
              /^(0|[1-9]\d*)$/.test(key) &&
              Number(key) < candidate.length),
        );
      }

      const prototype = Object.getPrototypeOf(candidate);

      if (prototype !== Object.prototype && prototype !== null) {
        return false;
      }

      for (const key of Reflect.ownKeys(candidate)) {
        if (typeof key !== "string") return false;

        const descriptor = Object.getOwnPropertyDescriptor(candidate, key);

        if (
          !descriptor ||
          !descriptor.enumerable ||
          !("value" in descriptor) ||
          !visit(descriptor.value)
        ) {
          return false;
        }
      }

      return true;
    } finally {
      ancestors.delete(candidate);
    }
  }

  try {
    return visit(value);
  } catch {
    // Proxies and unusual objects may throw during reflection.
    return false;
  }
}

export function isJsonObject(value: unknown): value is JsonObject {
  return isPlainRecord(value) && isJsonValue(value);
}

export function isEnvironmentalConditions(
  value: unknown,
): value is EnvironmentalConditions {
  if (!isRecord(value)) return false;

  return (
    typeof value.timeOfDayMinutes === "number" &&
    Number.isFinite(value.timeOfDayMinutes) &&
    value.timeOfDayMinutes >= 0 &&
    value.timeOfDayMinutes < 1440 &&
    typeof value.weather === "string" &&
    validWeatherConditions.includes(
      value.weather as (typeof validWeatherConditions)[number],
    ) &&
    typeof value.wind === "number" &&
    Number.isFinite(value.wind) &&
    value.wind >= 0 &&
    typeof value.temperatureCelsius === "number" &&
    Number.isFinite(value.temperatureCelsius)
  );
}

export function isEnvironmentalEventOccurrence(
  value: unknown,
): value is EnvironmentalEventOccurrence {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.type) &&
    isFiniteNonNegativeNumber(value.occurredAtSimulatedTimeSeconds) &&
    (value.phenomenonId === undefined ||
      isNonEmptyString(value.phenomenonId)) &&
    isRecord(value.data)
  );
}

export function isHistoricalRecordReference(
  value: unknown,
): value is HistoricalRecordReference {
  try {
    if (!isPlainRecord(value)) return false;

    const instanceId = readOwnDataProperty(value, "instanceId");
    const recordId = readOwnDataProperty(value, "recordId");

    return (
      instanceId.valid &&
      recordId.valid &&
      isNonEmptyString(instanceId.value) &&
      isNonEmptyString(recordId.value)
    );
  } catch {
    return false;
  }
}

function isHistoricalRecordReferenceArray(
  value: unknown,
): value is readonly HistoricalRecordReference[] {
  try {
    if (!Array.isArray(value)) return false;

    const lengthDescriptor = Object.getOwnPropertyDescriptor(value, "length");

    if (
      !lengthDescriptor ||
      !("value" in lengthDescriptor) ||
      !Number.isSafeInteger(lengthDescriptor.value) ||
      lengthDescriptor.value < 0
    ) {
      return false;
    }

    const length = lengthDescriptor.value;

    for (let index = 0; index < length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));

      if (
        !descriptor ||
        !descriptor.enumerable ||
        !("value" in descriptor) ||
        !isHistoricalRecordReference(descriptor.value)
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

function isExternalObservationPayload(
  value: unknown,
): value is ExternalObservationPayload {
  if (!isPlainRecord(value)) return false;

  const source = readOwnDataProperty(value, "source");
  const observationType = readOwnDataProperty(value, "observationType");
  const observedAt = readOwnDataProperty(value, "observedAt");
  const data = readOwnDataProperty(value, "data");

  return (
    source.valid &&
    observationType.valid &&
    observedAt.valid &&
    data.valid &&
    isNonEmptyString(source.value) &&
    isNonEmptyString(observationType.value) &&
    (observedAt.value === null || isValidUtcTimestamp(observedAt.value)) &&
    isJsonObject(data.value)
  );
}

function isSimulationDecisionPayload(
  value: unknown,
): value is SimulationDecisionPayload {
  if (!isPlainRecord(value)) return false;

  const processId = readOwnDataProperty(value, "processId");
  const outcome = readOwnDataProperty(value, "outcome");
  const decision = readOwnDataProperty(value, "decision");
  const details = readOwnDataProperty(value, "details");
  const configurationVersion = readOwnDataProperty(
    value,
    "configurationVersion",
  );

  return (
    processId.valid &&
    outcome.valid &&
    decision.valid &&
    details.valid &&
    configurationVersion.valid &&
    isNonEmptyString(processId.value) &&
    typeof outcome.value === "string" &&
    validDecisionOutcomes.includes(
      outcome.value as (typeof validDecisionOutcomes)[number],
    ) &&
    isNonEmptyString(decision.value) &&
    isJsonObject(details.value) &&
    (!configurationVersion.exists ||
      configurationVersion.value === undefined ||
      isNonEmptyString(configurationVersion.value))
  );
}

function isGeneratedOccurrencePayload(
  value: unknown,
): value is GeneratedOccurrencePayload {
  if (!isPlainRecord(value)) return false;

  const occurrenceId = readOwnDataProperty(value, "occurrenceId");
  const occurrenceType = readOwnDataProperty(value, "occurrenceType");
  const data = readOwnDataProperty(value, "data");

  return (
    occurrenceId.valid &&
    occurrenceType.valid &&
    data.valid &&
    isNonEmptyString(occurrenceId.value) &&
    isNonEmptyString(occurrenceType.value) &&
    isJsonObject(data.value)
  );
}

function isAuthoritativeStateChangePayload(
  value: unknown,
): value is AuthoritativeStateChangePayload {
  if (!isPlainRecord(value)) return false;

  const subject = readOwnDataProperty(value, "subject");
  const previousValue = readOwnDataProperty(value, "previousValue");
  const resultingValue = readOwnDataProperty(value, "resultingValue");
  const configurationVersion = readOwnDataProperty(
    value,
    "configurationVersion",
  );

  return (
    subject.valid &&
    previousValue.valid &&
    resultingValue.valid &&
    configurationVersion.valid &&
    isNonEmptyString(subject.value) &&
    isJsonValue(previousValue.value) &&
    isJsonValue(resultingValue.value) &&
    (!configurationVersion.exists ||
      configurationVersion.value === undefined ||
      isNonEmptyString(configurationVersion.value))
  );
}

function isLifecycleOperationPayload(
  value: unknown,
): value is LifecycleOperationPayload {
  if (!isPlainRecord(value)) return false;

  const operation = readOwnDataProperty(value, "operation");
  const outcome = readOwnDataProperty(value, "outcome");
  const details = readOwnDataProperty(value, "details");

  return (
    operation.valid &&
    outcome.valid &&
    details.valid &&
    typeof operation.value === "string" &&
    validLifecycleOperations.includes(
      operation.value as (typeof validLifecycleOperations)[number],
    ) &&
    typeof outcome.value === "string" &&
    validLifecycleOutcomes.includes(
      outcome.value as (typeof validLifecycleOutcomes)[number],
    ) &&
    isJsonObject(details.value)
  );
}

function isValidHistoricalPayload(
  type: HistoricalRecordType,
  payload: unknown,
): boolean {
  switch (type) {
    case "external-observation":
      return isExternalObservationPayload(payload);
    case "simulation-decision":
      return isSimulationDecisionPayload(payload);
    case "generated-occurrence":
      return isGeneratedOccurrencePayload(payload);
    case "authoritative-state-change":
      return isAuthoritativeStateChangePayload(payload);
    case "lifecycle-operation":
      return isLifecycleOperationPayload(payload);
  }
}

function hasValidHistoricalRecordFields(
  value: Record<string, unknown>,
): value is Record<string, unknown> & {
  id: string;
  instanceId: string;
  simulatedTimeSeconds: number;
  recordedAt: string;
  type: HistoricalRecordType;
  payload: unknown;
} {
  const id = readOwnDataProperty(value, "id");
  const instanceId = readOwnDataProperty(value, "instanceId");
  const simulatedTimeSeconds = readOwnDataProperty(
    value,
    "simulatedTimeSeconds",
  );
  const recordedAt = readOwnDataProperty(value, "recordedAt");
  const type = readOwnDataProperty(value, "type");
  const payload = readOwnDataProperty(value, "payload");
  const causedBy = readOwnDataProperty(value, "causedBy");

  return (
    id.valid &&
    instanceId.valid &&
    simulatedTimeSeconds.valid &&
    recordedAt.valid &&
    type.valid &&
    payload.valid &&
    causedBy.valid &&
    isNonEmptyString(id.value) &&
    isNonEmptyString(instanceId.value) &&
    isFiniteNonNegativeNumber(simulatedTimeSeconds.value) &&
    isValidUtcTimestamp(recordedAt.value) &&
    typeof type.value === "string" &&
    validHistoricalRecordTypes.includes(type.value as HistoricalRecordType) &&
    payload.exists &&
    (causedBy.value === undefined ||
      isHistoricalRecordReferenceArray(causedBy.value))
  );
}

/**
 * Validates caller-submitted records. The repository-owned sequence
 * property is explicitly disallowed on this input contract.
 */
export function isHistoricalRecordInput(
  value: unknown,
): value is HistoricalRecordInput {
  try {
    if (!isPlainRecord(value)) return false;

    const sequence = readOwnDataProperty(value, "sequence");

    if (sequence.exists && sequence.valid) return false;
    if (!sequence.valid) return false;

    if (!hasValidHistoricalRecordFields(value)) return false;

    const type = readOwnDataProperty(value, "type");
    const payload = readOwnDataProperty(value, "payload");

    return (
      type.valid &&
      payload.valid &&
      isValidHistoricalPayload(
        type.value as HistoricalRecordType,
        payload.value,
      )
    );
  } catch {
    return false;
  }
}

/**
 * Validates records after repository commitment.
 */
export function isCommittedHistoricalRecord(
  value: unknown,
): value is CommittedHistoricalRecord {
  try {
    if (!isPlainRecord(value)) return false;
    if (!hasValidHistoricalRecordFields(value)) return false;

    const sequence = readOwnDataProperty(value, "sequence");
    const causedBy = readOwnDataProperty(value, "causedBy");
    const type = readOwnDataProperty(value, "type");
    const payload = readOwnDataProperty(value, "payload");

    return (
      sequence.valid &&
      causedBy.valid &&
      type.valid &&
      payload.valid &&
      isPositiveSafeInteger(sequence.value) &&
      isHistoricalRecordReferenceArray(causedBy.value) &&
      isValidHistoricalPayload(
        type.value as HistoricalRecordType,
        payload.value,
      )
    );
  } catch {
    return false;
  }
}

function isEnvironmentalInstanceShape(
  value: unknown,
): value is EnvironmentalInstance {
  if (!isPlainRecord(value)) return false;

  const id = readOwnDataProperty(value, "id");
  const environmentId = readOwnDataProperty(value, "environmentId");
  const createdAt = readOwnDataProperty(value, "createdAt");
  const updatedAt = readOwnDataProperty(value, "updatedAt");
  const revision = readOwnDataProperty(value, "revision");
  const status = readOwnDataProperty(value, "status");
  const retiredAt = readOwnDataProperty(value, "retiredAt");
  const simulatedAt = readOwnDataProperty(value, "simulatedAt");
  const simulatedTimeSeconds = readOwnDataProperty(
    value,
    "simulatedTimeSeconds",
  );
  const timeRate = readOwnDataProperty(value, "timeRate");
  const paused = readOwnDataProperty(value, "paused");
  const lastAdvancedAt = readOwnDataProperty(value, "lastAdvancedAt");
  const conditions = readOwnDataProperty(value, "conditions");

  return (
    id.valid &&
    environmentId.valid &&
    createdAt.valid &&
    updatedAt.valid &&
    revision.valid &&
    status.valid &&
    retiredAt.valid &&
    simulatedAt.valid &&
    simulatedTimeSeconds.valid &&
    timeRate.valid &&
    paused.valid &&
    lastAdvancedAt.valid &&
    conditions.valid &&
    isNonEmptyString(id.value) &&
    isNonEmptyString(environmentId.value) &&
    isValidTimestampString(createdAt.value) &&
    isValidTimestampString(updatedAt.value) &&
    isNonNegativeSafeInteger(revision.value) &&
    (status.value === "active" || status.value === "retired") &&
    (retiredAt.value === null || isValidTimestampString(retiredAt.value)) &&
    (status.value === "active"
      ? retiredAt.value === null
      : retiredAt.value !== null) &&
    isValidTimestampString(simulatedAt.value) &&
    isFiniteNonNegativeNumber(simulatedTimeSeconds.value) &&
    typeof timeRate.value === "number" &&
    Number.isFinite(timeRate.value) &&
    timeRate.value > 0 &&
    typeof paused.value === "boolean" &&
    isValidTimestampString(lastAdvancedAt.value) &&
    hasOnlyDataProperties(conditions.value) &&
    isEnvironmentalConditions(conditions.value)
  );
}

/**
 * Validates a complete snapshot and its relationship to the embedded
 * authoritative instance state.
 */
export function isEnvironmentalInstanceSnapshot(
  value: unknown,
): value is EnvironmentalInstanceSnapshot {
  try {
    if (!isPlainRecord(value)) return false;

    const id = readOwnDataProperty(value, "id");
    const instanceId = readOwnDataProperty(value, "instanceId");
    const simulatedTimeSeconds = readOwnDataProperty(
      value,
      "simulatedTimeSeconds",
    );
    const historySequence = readOwnDataProperty(value, "historySequence");
    const capturedAt = readOwnDataProperty(value, "capturedAt");
    const state = readOwnDataProperty(value, "state");

    if (
      !id.valid ||
      !instanceId.valid ||
      !simulatedTimeSeconds.valid ||
      !historySequence.valid ||
      !capturedAt.valid ||
      !state.valid ||
      !isNonEmptyString(id.value) ||
      !isNonEmptyString(instanceId.value) ||
      !isFiniteNonNegativeNumber(simulatedTimeSeconds.value) ||
      !isNonNegativeSafeInteger(historySequence.value) ||
      !isValidUtcTimestamp(capturedAt.value) ||
      !isEnvironmentalInstanceShape(state.value)
    ) {
      return false;
    }

    const stateId = readOwnDataProperty(state.value, "id");
    const stateSimulatedTimeSeconds = readOwnDataProperty(
      state.value,
      "simulatedTimeSeconds",
    );

    return (
      stateId.valid &&
      stateSimulatedTimeSeconds.valid &&
      stateId.value === instanceId.value &&
      stateSimulatedTimeSeconds.value === simulatedTimeSeconds.value
    );
  } catch {
    return false;
  }
}

export function isEnvironmentalInstance(
  value: unknown,
): value is EnvironmentalInstance {
  try {
    return isEnvironmentalInstanceShape(value);
  } catch {
    return false;
  }
}
