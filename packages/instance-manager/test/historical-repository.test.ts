import { expect } from "chai";

import type {
  EnvironmentalInstance,
  EnvironmentalInstanceSnapshot,
  HistoricalRecordInput,
} from "@sanctuary/environment-models";

import {
  HistoricalRecordConflictError,
  InMemoryInstanceRepository,
  InvalidHistoryCommitError,
  InvalidSnapshotError,
  SnapshotConflictError,
} from "../src/index.js";

import { RepositoryInstanceNotFoundError } from "../src/repository-errors.js";

function createInstance(id: string): EnvironmentalInstance {
  const timestamp = "2026-12-28T12:00:00.000Z";

  return {
    id,
    environmentId: "environment-1",
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: 0,
    status: "active",
    retiredAt: null,
    simulatedAt: timestamp,
    simulatedTimeSeconds: 0,
    timeRate: 60,
    paused: false,
    lastAdvancedAt: timestamp,
    conditions: {
      timeOfDayMinutes: 720,
      weather: "cloudy",
      wind: 4,
      temperatureCelsius: 18,
    },
  };
}

function createInvalidInstance(
  overrides: Partial<EnvironmentalInstance> = {},
): EnvironmentalInstance {
  return {
    ...createInstance("instance-1"),
    ...overrides,
  };
}

function createRecord(
  id: string,
  instanceId = "instance-1",
  simulatedTimeSeconds = 120,
): HistoricalRecordInput {
  return {
    id,
    instanceId,
    simulatedTimeSeconds,
    recordedAt: "2026-12-28T12:00:00.000Z",
    type: "external-observation",
    payload: {
      source: "weather-service",
      observationType: "weather",
      observedAt: "2026-12-28T11:59:00.000Z",
      data: {
        temperatureCelsius: 18,
        weather: "cloudy",
      },
    },
  };
}

function createSnapshot(
  id: string,
  historySequence: number,
  instanceId = "instance-1",
): EnvironmentalInstanceSnapshot {
  const state = createInstance(instanceId);

  return {
    id,
    instanceId,
    simulatedTimeSeconds: state.simulatedTimeSeconds,
    historySequence,
    capturedAt: "2026-12-28T12:00:00.000Z",
    state,
  };
}

describe("InMemoryInstanceRepository historical records", () => {
  let repository: InMemoryInstanceRepository;

  beforeEach(async () => {
    repository = new InMemoryInstanceRepository();

    await repository.create(createInstance("instance-1"));
    await repository.create(createInstance("instance-2"));
  });

  it("assigns the first sequence as one", async () => {
    const record = await repository.appendHistoricalRecord(
      createRecord("record-1"),
    );

    expect(record.sequence).to.equal(1);
  });

  it("increments sequences independently for each instance", async () => {
    const first = await repository.appendHistoricalRecord(
      createRecord("record-1", "instance-1"),
    );

    const second = await repository.appendHistoricalRecord(
      createRecord("record-2", "instance-2"),
    );

    const third = await repository.appendHistoricalRecord(
      createRecord("record-3", "instance-1"),
    );

    expect(first.sequence).to.equal(1);
    expect(second.sequence).to.equal(1);
    expect(third.sequence).to.equal(2);
  });

  it("uses sequence to distinguish records at the same simulated time", async () => {
    const first = await repository.appendHistoricalRecord(
      createRecord("record-1", "instance-1", 120),
    );

    const second = await repository.appendHistoricalRecord(
      createRecord("record-2", "instance-1", 120),
    );

    expect(first.simulatedTimeSeconds).to.equal(second.simulatedTimeSeconds);
    expect(first.sequence).to.be.lessThan(second.sequence);
  });

  it("returns the original committed record for an identical retry", async () => {
    const input = createRecord("record-1");

    const original = await repository.appendHistoricalRecord(input);
    const retry = await repository.appendHistoricalRecord(
      structuredClone(input),
    );

    expect(retry).to.deep.equal(original);
    expect(retry.sequence).to.equal(1);
  });

  it("rejects reuse of a record ID with different content", async () => {
    await repository.appendHistoricalRecord(createRecord("record-1"));

    const conflictingRecord = {
      ...createRecord("record-1"),
      simulatedTimeSeconds: 240,
    };

    let caught: unknown;

    try {
      await repository.appendHistoricalRecord(conflictingRecord);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(HistoricalRecordConflictError);
  });

  it("does not consume a sequence after a conflicting retry", async () => {
    await repository.appendHistoricalRecord(createRecord("record-1"));

    let caught: unknown;

    try {
      await repository.appendHistoricalRecord({
        ...createRecord("record-1"),
        simulatedTimeSeconds: 240,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(HistoricalRecordConflictError);

    const next = await repository.appendHistoricalRecord(
      createRecord("record-2"),
    );

    expect(next.sequence).to.equal(2);
  });

  it("rejects records belonging to an unknown instance", async () => {
    let caught: unknown;

    try {
      await repository.appendHistoricalRecord(
        createRecord("record-1", "missing-instance"),
      );
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(RepositoryInstanceNotFoundError);
    expect((caught as Error).message).to.contain("missing-instance");
  });

  it("does not retain mutations to caller-owned record input", async () => {
    const input = createRecord("record-1");

    await repository.appendHistoricalRecord(input);

    if (input.type !== "external-observation") {
      throw new Error("Expected an external observation record.");
    }

    const mutableData = input.payload.data as {
      temperatureCelsius: number;
    };
    mutableData.temperatureCelsius = 99;
    const retry = await repository.appendHistoricalRecord(
      createRecord("record-1"),
    );

    expect(retry.payload).to.deep.equal({
      source: "weather-service",
      observationType: "weather",
      observedAt: "2026-12-28T11:59:00.000Z",
      data: {
        temperatureCelsius: 18,
        weather: "cloudy",
      },
    });
  });

  it("does not expose stored records through returned values", async () => {
    const record = await repository.appendHistoricalRecord(
      createRecord("record-1"),
    );

    if (record.type !== "external-observation") {
      throw new Error("Expected an external observation record.");
    }

    const mutableData = record.payload.data as {
      temperatureCelsius: number;
    };

    mutableData.temperatureCelsius = 99;

    const retry = await repository.appendHistoricalRecord(
      createRecord("record-1"),
    );

    if (retry.type !== "external-observation") {
      throw new Error("Expected an external observation record.");
    }

    expect(retry.payload.data.temperatureCelsius).to.equal(18);
  });
});

describe("InMemoryInstanceRepository snapshots", () => {
  let repository: InMemoryInstanceRepository;

  beforeEach(async () => {
    repository = new InMemoryInstanceRepository();

    await repository.create(createInstance("instance-1"));
  });

  it("accepts a snapshot at history sequence zero", async () => {
    const snapshot = await repository.saveSnapshot(
      createSnapshot("snapshot-1", 0),
    );

    expect(snapshot.historySequence).to.equal(0);
  });

  it("accepts a snapshot at an earlier committed history boundary", async () => {
    await repository.appendHistoricalRecord(createRecord("record-1"));
    await repository.appendHistoricalRecord(
      createRecord("record-2", "instance-1", 240),
    );

    const snapshot = await repository.saveSnapshot(
      createSnapshot("snapshot-1", 1),
    );

    expect(snapshot.historySequence).to.equal(1);
  });

  it("rejects a snapshot beyond the highest committed sequence", async () => {
    await repository.appendHistoricalRecord(createRecord("record-1"));

    let caught: unknown;

    try {
      await repository.saveSnapshot(createSnapshot("snapshot-1", 2));
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(InvalidSnapshotError);
  });

  it("returns the original snapshot for an identical retry", async () => {
    const input = createSnapshot("snapshot-1", 0);

    const original = await repository.saveSnapshot(input);
    const retry = await repository.saveSnapshot(structuredClone(input));

    expect(retry).to.deep.equal(original);
  });

  it("rejects reuse of a snapshot ID with different content", async () => {
    await repository.saveSnapshot(createSnapshot("snapshot-1", 0));

    let caught: unknown;

    try {
      await repository.saveSnapshot({
        ...createSnapshot("snapshot-1", 0),
        capturedAt: "2026-12-28T13:00:00.000Z",
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(SnapshotConflictError);
  });

  it("does not expose stored snapshot state through returned values", async () => {
    const snapshot = await repository.saveSnapshot(
      createSnapshot("snapshot-1", 0),
    );

    const mutableState = snapshot.state as EnvironmentalInstance;
    mutableState.conditions.temperatureCelsius = 99;

    const retry = await repository.saveSnapshot(
      createSnapshot("snapshot-1", 0),
    );

    expect(retry.state.conditions.temperatureCelsius).to.equal(18);
  });
});

describe("InMemoryInstanceRepository atomic history updates", () => {
  let repository: InMemoryInstanceRepository;

  beforeEach(async () => {
    repository = new InMemoryInstanceRepository();

    await repository.create(createInstance("instance-1"));
  });

  it("updates authoritative state and appends all supplied records", async () => {
    const nextInstance = {
      ...createInstance("instance-1"),
      revision: 1,
      conditions: {
        ...createInstance("instance-1").conditions,
        temperatureCelsius: 20,
      },
    };

    const records = await repository.updateWithHistory(nextInstance, [
      createRecord("record-1"),
      createRecord("record-2", "instance-1", 240),
    ]);

    const instances = await repository.loadAll();

    expect(records.map((record) => record.sequence)).to.deep.equal([1, 2]);
    expect(instances[0]?.revision).to.equal(1);
    expect(instances[0]?.conditions.temperatureCelsius).to.equal(20);
  });

  it("rejects an atomic update with no historical records", async () => {
    let caught: unknown;

    try {
      await repository.updateWithHistory(createInstance("instance-1"), []);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(InvalidHistoryCommitError);
  });

  it("does not partially update state or append records after a conflict", async () => {
    await repository.appendHistoricalRecord(createRecord("existing-record"));

    const nextInstance = {
      ...createInstance("instance-1"),
      revision: 1,
      conditions: {
        ...createInstance("instance-1").conditions,
        temperatureCelsius: 25,
      },
    };

    let caught: unknown;

    try {
      await repository.updateWithHistory(nextInstance, [
        createRecord("new-record"),
        {
          ...createRecord("existing-record"),
          simulatedTimeSeconds: 999,
        },
      ]);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(HistoricalRecordConflictError);

    const instances = await repository.loadAll();

    expect(instances[0]?.revision).to.equal(0);
    expect(instances[0]?.conditions.temperatureCelsius).to.equal(18);

    const nextRecord = await repository.appendHistoricalRecord(
      createRecord("after-failure"),
    );

    // The failed batch must not have consumed a sequence.
    expect(nextRecord.sequence).to.equal(2);

    // Nor may the first record in that batch have been committed.
    const stagedRecord = await repository.appendHistoricalRecord(
      createRecord("new-record"),
    );

    expect(stagedRecord.sequence).to.equal(3);
  });

  it("returns existing records without allocating new sequences during retries", async () => {
    const input = createRecord("record-1");

    const first = await repository.updateWithHistory(
      {
        ...createInstance("instance-1"),
        revision: 1,
      },
      [input],
    );

    const retry = await repository.updateWithHistory(
      {
        ...createInstance("instance-1"),
        revision: 1,
      },
      [structuredClone(input)],
    );

    expect(first[0]?.sequence).to.equal(1);
    expect(retry[0]?.sequence).to.equal(1);

    const next = await repository.appendHistoricalRecord(
      createRecord("record-2"),
    );

    expect(next.sequence).to.equal(2);
  });

  it("rejects an invalid instance without changing authoritative state or history", async () => {
    const invalidInstance = {
      ...createInstance("instance-1"),
      revision: 1,
      conditions: {
        ...createInstance("instance-1").conditions,
        temperatureCelsius: "hot" as unknown as number,
      },
    };

    let caught: unknown;

    try {
      await repository.updateWithHistory(invalidInstance, [
        createRecord("record-1"),
      ]);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(Error);
    expect((caught as Error).message).to.contain(
      "Invalid environmental instance",
    );

    const instances = await repository.loadAll();

    expect(instances[0]?.revision).to.equal(0);
    expect(instances[0]?.conditions.temperatureCelsius).to.equal(18);

    const nextRecord = await repository.appendHistoricalRecord(
      createRecord("record-2"),
    );

    expect(nextRecord.sequence).to.equal(1);
  });
});

describe("InMemoryInstanceRepository instance validation", () => {
  let repository: InMemoryInstanceRepository;

  beforeEach(() => {
    repository = new InMemoryInstanceRepository();
  });

  it("rejects invalid instances during creation", async () => {
    const invalid = createInvalidInstance({
      revision: -1,
    });

    let caught: unknown;

    try {
      await repository.create(invalid);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(Error);
    expect((caught as Error).message).to.equal(
      "Invalid environmental instance.",
    );

    expect(await repository.loadAll()).to.deep.equal([]);
  });

  it("rejects invalid updates without changing the existing instance", async () => {
    const original = createInstance("instance-1");
    await repository.create(original);

    const invalid = createInvalidInstance({
      revision: -1,
    });

    let caught: unknown;

    try {
      await repository.update(invalid);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(Error);
    expect((caught as Error).message).to.equal(
      "Invalid environmental instance.",
    );

    expect(await repository.loadAll()).to.deep.equal([original]);
  });
});
