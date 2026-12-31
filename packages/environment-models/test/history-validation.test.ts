import { expect } from "chai";

import {
  isCommittedHistoricalRecord,
  isEnvironmentalInstance,
  isEnvironmentalInstanceSnapshot,
  isHistoricalRecordInput,
  isHistoricalRecordReference,
  isJsonObject,
  isJsonValue,
} from "@sanctuary/environment-models";

describe("historical record validation", () => {
  const validInput = {
    id: "record-1",
    instanceId: "instance-1",
    simulatedTimeSeconds: 120,
    recordedAt: "2026-12-28T12:00:00.000Z",
    type: "external-observation" as const,
    payload: {
      source: "weather-service",
      observationType: "weather",
      observedAt: "2026-12-28T11:59:00.000Z",
      data: {
        temperatureCelsius: 18.5,
        weather: "cloudy",
      },
    },
  };

  it("accepts a valid historical record input", () => {
    expect(isHistoricalRecordInput(validInput)).to.equal(true);
  });

  it("accepts a record without causal references", () => {
    expect(isHistoricalRecordInput(validInput)).to.equal(true);
  });

  it("accepts valid causal references", () => {
    const record = {
      ...validInput,
      causedBy: [
        {
          instanceId: "instance-1",
          recordId: "record-previous",
        },
      ],
    };

    expect(isHistoricalRecordInput(record)).to.equal(true);
  });

  it("rejects empty identities", () => {
    expect(isHistoricalRecordInput({ ...validInput, id: " " })).to.equal(false);

    expect(isHistoricalRecordInput({ ...validInput, instanceId: "" })).to.equal(
      false,
    );
  });

  it("rejects invalid simulated times", () => {
    for (const simulatedTimeSeconds of [-1, NaN, Infinity, -Infinity]) {
      expect(
        isHistoricalRecordInput({
          ...validInput,
          simulatedTimeSeconds,
        }),
      ).to.equal(false);
    }
  });

  it("rejects timestamps without the UTC Z suffix", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        recordedAt: "2026-12-28T12:00:00+00:00",
      }),
    ).to.equal(false);
  });

  it("rejects invalid calendar dates", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        recordedAt: "2026-02-29T12:00:00Z",
      }),
    ).to.equal(false);

    expect(
      isHistoricalRecordInput({
        ...validInput,
        recordedAt: "2026-02-30T12:00:00Z",
      }),
    ).to.equal(false);
  });

  it("accepts a valid leap-day timestamp", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        recordedAt: "2024-02-29T12:00:00Z",
      }),
    ).to.equal(true);
  });

  it("rejects a caller-supplied sequence", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        sequence: 1,
      }),
    ).to.equal(false);
  });

  it("rejects an unsupported record category", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        type: "unknown-category",
      }),
    ).to.equal(false);
  });

  it("rejects invalid payload data", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        payload: {
          ...validInput.payload,
          data: {
            temperatureCelsius: Infinity,
          },
        },
      }),
    ).to.equal(false);
  });

  it("rejects malformed causal references", () => {
    expect(
      isHistoricalRecordInput({
        ...validInput,
        causedBy: [{ instanceId: "instance-1" }],
      }),
    ).to.equal(false);
  });

  it("rejects sparse causal-reference arrays", () => {
    const causedBy = new Array(1);

    expect(
      isHistoricalRecordInput({
        ...validInput,
        causedBy,
      }),
    ).to.equal(false);
  });
});

describe("committed historical record validation", () => {
  const validRecord = {
    id: "record-1",
    instanceId: "instance-1",
    simulatedTimeSeconds: 120,
    recordedAt: "2026-12-28T12:00:00Z",
    type: "simulation-decision" as const,
    payload: {
      processId: "weather-process",
      outcome: "accepted" as const,
      decision: "apply-weather-transition",
      details: {
        reason: "conditions-met",
      },
    },
    causedBy: [],
    sequence: 1,
  };

  it("accepts a committed record with a positive sequence", () => {
    expect(isCommittedHistoricalRecord(validRecord)).to.equal(true);
  });

  it("rejects zero, negative, fractional, and unsafe sequences", () => {
    for (const sequence of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(
        isCommittedHistoricalRecord({
          ...validRecord,
          sequence,
        }),
      ).to.equal(false);
    }
  });

  it("rejects missing causal-reference collections", () => {
    const record = { ...validRecord };
    Reflect.deleteProperty(record, "causedBy");

    expect(isCommittedHistoricalRecord(record)).to.equal(false);
  });
});

describe("JSON value validation", () => {
  it("accepts JSON primitives and finite numbers", () => {
    for (const value of [null, "text", true, false, 0, -12.5]) {
      expect(isJsonValue(value)).to.equal(true);
    }
  });

  it("rejects non-finite numbers", () => {
    expect(isJsonValue(NaN)).to.equal(false);
    expect(isJsonValue(Infinity)).to.equal(false);
    expect(isJsonValue(-Infinity)).to.equal(false);
  });

  it("rejects unsupported runtime values", () => {
    expect(isJsonValue(undefined)).to.equal(false);
    expect(isJsonValue(1n)).to.equal(false);
    expect(isJsonValue(Symbol("value"))).to.equal(false);
    expect(isJsonValue(() => undefined)).to.equal(false);
    expect(isJsonValue(new Date())).to.equal(false);
    expect(isJsonValue(new Map())).to.equal(false);
  });

  it("accepts nested plain objects and dense arrays", () => {
    expect(
      isJsonObject({
        conditions: {
          temperatureCelsius: 18.5,
        },
        events: ["rain", "wind"],
      }),
    ).to.equal(true);
  });

  it("rejects sparse arrays", () => {
    const sparse = new Array(2);
    sparse[1] = "present";

    expect(isJsonValue(sparse)).to.equal(false);
  });

  it("rejects circular references", () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;

    expect(isJsonValue(circular)).to.equal(false);
  });

  it("allows repeated references that are not circular", () => {
    const shared = { value: 10 };

    expect(
      isJsonValue({
        first: shared,
        second: shared,
      }),
    ).to.equal(true);
  });

  it("rejects symbol-keyed properties", () => {
    const value = {
      [Symbol("extra")]: "unsupported",
    };

    expect(isJsonValue(value)).to.equal(false);
  });

  it("rejects accessor properties without invoking them", () => {
    let getterInvoked = false;

    const value = Object.defineProperty({}, "data", {
      enumerable: true,
      get() {
        getterInvoked = true;
        return "value";
      },
    });

    expect(isJsonValue(value)).to.equal(false);
    expect(getterInvoked).to.equal(false);
  });
});

describe("historical record references", () => {
  it("accepts a valid reference", () => {
    expect(
      isHistoricalRecordReference({
        instanceId: "instance-1",
        recordId: "record-1",
      }),
    ).to.equal(true);
  });

  it("rejects incomplete references", () => {
    expect(
      isHistoricalRecordReference({
        instanceId: "instance-1",
      }),
    ).to.equal(false);
  });
});

describe("environmental instance snapshot validation", () => {
  const state = {
    id: "instance-1",
    environmentId: "environment-1",
    createdAt: "2026-12-28T11:00:00.000Z",
    updatedAt: "2026-12-28T12:00:00.000Z",
    revision: 3,
    status: "active" as const,
    retiredAt: null,
    simulatedAt: "2026-12-28T12:00:00.000Z",
    simulatedTimeSeconds: 120,
    timeRate: 60,
    paused: false,
    lastAdvancedAt: "2026-12-28T12:00:00.000Z",
    conditions: {
      timeOfDayMinutes: 720,
      weather: "cloudy" as const,
      wind: 4,
      temperatureCelsius: 18,
    },
  };

  const validSnapshot = {
    id: "snapshot-1",
    instanceId: "instance-1",
    simulatedTimeSeconds: 120,
    historySequence: 4,
    capturedAt: "2026-12-28T12:00:00.000Z",
    state,
  };

  it("accepts a consistent snapshot", () => {
    expect(isEnvironmentalInstanceSnapshot(validSnapshot)).to.equal(true);
  });

  it("accepts a snapshot with history sequence zero", () => {
    expect(
      isEnvironmentalInstanceSnapshot({
        ...validSnapshot,
        historySequence: 0,
      }),
    ).to.equal(true);
  });

  it("rejects a snapshot with a mismatched instance ID", () => {
    expect(
      isEnvironmentalInstanceSnapshot({
        ...validSnapshot,
        instanceId: "another-instance",
      }),
    ).to.equal(false);
  });

  it("rejects a snapshot with mismatched simulated time", () => {
    expect(
      isEnvironmentalInstanceSnapshot({
        ...validSnapshot,
        simulatedTimeSeconds: 121,
      }),
    ).to.equal(false);
  });

  it("rejects invalid history sequence values", () => {
    for (const historySequence of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(
        isEnvironmentalInstanceSnapshot({
          ...validSnapshot,
          historySequence,
        }),
      ).to.equal(false);
    }
  });

  it("rejects incomplete embedded instance state", () => {
    expect(
      isEnvironmentalInstanceSnapshot({
        ...validSnapshot,
        state: {
          id: "instance-1",
        },
      }),
    ).to.equal(false);
  });
});
describe("defensive validation of historical records and snapshots", () => {
  const createHistoricalRecord = () => ({
    id: "record-1",
    instanceId: "instance-1",
    simulatedTimeSeconds: 120,
    recordedAt: "2026-12-28T12:00:00.000Z",
    type: "external-observation" as const,
    payload: {
      source: "weather-service",
      observationType: "weather",
      observedAt: "2026-12-28T11:59:00.000Z",
      data: {
        temperatureCelsius: 18.5,
        weather: "cloudy",
      },
    },
  });

  it("rejects historical record accessors without invoking them", () => {
    let getterInvoked = false;

    const record = {
      ...createHistoricalRecord(),
    };

    Object.defineProperty(record, "instanceId", {
      enumerable: true,
      get() {
        getterInvoked = true;
        return "woodland-office";
      },
    });

    expect(isHistoricalRecordInput(record)).to.equal(false);
    expect(getterInvoked).to.equal(false);
  });

  it("rejects proxies that throw during reflection", () => {
    const record = new Proxy(createHistoricalRecord(), {
      getPrototypeOf() {
        throw new Error("Prototype inspection failed");
      },
    });

    expect(isHistoricalRecordInput(record)).to.equal(false);
  });

  it("rejects accessor-backed causal reference entries without invoking them", () => {
    let getterInvoked = false;

    const reference = {
      instanceId: "woodland-office",
      recordId: "record-001",
    };

    const references: unknown[] = [];

    Object.defineProperty(references, "0", {
      enumerable: true,
      configurable: true,
      get() {
        getterInvoked = true;
        return reference;
      },
    });

    references.length = 1;

    const record = {
      ...createHistoricalRecord(),
      causedBy: references,
    };

    expect(isHistoricalRecordInput(record)).to.equal(false);
    expect(getterInvoked).to.equal(false);
  });

  it("rejects proxies that throw during property inspection", () => {
    const record = new Proxy(createHistoricalRecord(), {
      getOwnPropertyDescriptor() {
        throw new Error("Property inspection failed");
      },
    });

    expect(isHistoricalRecordInput(record)).to.equal(false);
  });

  it("rejects nested payload accessors without invoking them", () => {
    let getterInvoked = false;

    const payload = createHistoricalRecord().payload;

    Object.defineProperty(payload.data, "temperatureCelsius", {
      enumerable: true,
      get() {
        getterInvoked = true;
        return 18.5;
      },
    });

    const record = {
      ...createHistoricalRecord(),
      payload,
    };

    expect(isHistoricalRecordInput(record)).to.equal(false);
    expect(getterInvoked).to.equal(false);
  });
});
describe("isEnvironmentalInstance validation", () => {
  const validInstance = {
    id: "instance-1",
    environmentId: "environment-1",
    createdAt: "2026-12-28T11:00:00.000Z",
    updatedAt: "2026-12-28T12:00:00.000Z",
    revision: 3,
    status: "active" as const,
    retiredAt: null,
    simulatedAt: "2026-12-28T12:00:00.000Z",
    simulatedTimeSeconds: 120,
    timeRate: 60,
    paused: false,
    lastAdvancedAt: "2026-12-28T12:00:00.000Z",
    conditions: {
      timeOfDayMinutes: 720,
      weather: "cloudy" as const,
      wind: 4,
      temperatureCelsius: 18,
    },
  };

  it("accepts a valid active environmental instance", () => {
    expect(isEnvironmentalInstance(validInstance)).to.equal(true);
  });

  it("accepts a valid retired environmental instance", () => {
    const retiredInstance = {
      ...validInstance,
      status: "retired" as const,
      retiredAt: "2026-12-28T13:00:00.000Z",
    };

    expect(isEnvironmentalInstance(retiredInstance)).to.equal(true);
  });

  it("rejects an active instance with a retirement timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      retiredAt: "2026-12-28T13:00:00.000Z",
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects a retired instance without a retirement timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      status: "retired" as const,
      retiredAt: null,
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with an invalid createdAt timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      createdAt: "invalid-timestamp",
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with an invalid updatedAt timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      updatedAt: "invalid-timestamp",
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with an invalid simulatedAt timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      simulatedAt: "invalid-timestamp",
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with an invalid lastAdvancedAt timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      lastAdvancedAt: "invalid-timestamp",
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with an invalid retiredAt timestamp", () => {
    const invalidInstance = {
      ...validInstance,
      status: "retired" as const,
      retiredAt: "invalid-timestamp",
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with a negative revision number", () => {
    const invalidInstance = {
      ...validInstance,
      revision: -1,
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects an instance with a zero timeRate", () => {
    const invalidInstance = {
      ...validInstance,
      timeRate: 0,
    };

    expect(isEnvironmentalInstance(invalidInstance)).to.equal(false);
  });

  it("rejects instance accessors without invoking them", () => {
    let getterInvoked = false;

    const instance = { ...validInstance };

    Object.defineProperty(instance, "environmentId", {
      enumerable: true,
      get() {
        getterInvoked = true;
        return "environment-1";
      },
    });

    expect(isEnvironmentalInstance(instance)).to.equal(false);
    expect(getterInvoked).to.equal(false);
  });

  it("rejects proxies that throw during reflection", () => {
    const instance = new Proxy(validInstance, {
      getPrototypeOf() {
        throw new Error("Prototype inspection failed");
      },
    });

    expect(isEnvironmentalInstance(instance)).to.equal(false);
  });
});
