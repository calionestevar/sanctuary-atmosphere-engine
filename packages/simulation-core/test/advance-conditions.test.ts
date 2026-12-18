import { expect } from "chai";

import type { EnvironmentalConditions } from "@sanctuary/environment-models";

import { advanceConditions } from "../src/index.ts";

const initialConditions: EnvironmentalConditions = {
  timeOfDayMinutes: 600,
  weather: "clear",
  wind: 5,
  temperatureCelsius: 20,
};

describe("advanceConditions", () => {
  it("does not advance when elapsed simulated time is zero", () => {
    const result = advanceConditions(initialConditions, 0);

    expect(result).to.deep.equal(initialConditions);
  });

  it("converts 60 simulated seconds into one simulated minute", () => {
    const result = advanceConditions(initialConditions, 60);

    expect(result.timeOfDayMinutes).to.equal(601);
  });

  it("converts 3600 simulated seconds into one simulated hour", () => {
    const result = advanceConditions(initialConditions, 3600);

    expect(result.timeOfDayMinutes).to.equal(660);
  });

  it("preserves fractional simulated seconds", () => {
    const result = advanceConditions(initialConditions, 0.5);

    expect(result.timeOfDayMinutes).to.be.closeTo(600 + 0.5 / 60, 0.0000000001);
  });

  it("wraps time of day across midnight", () => {
    const conditions = {
      ...initialConditions,
      timeOfDayMinutes: 1439.5,
    };

    const result = advanceConditions(conditions, 60);

    expect(result.timeOfDayMinutes).to.equal(0.5);
  });

  it("preserves other environmental conditions", () => {
    const result = advanceConditions(initialConditions, 3600);

    expect(result.weather).to.equal(initialConditions.weather);
    expect(result.wind).to.equal(initialConditions.wind);
    expect(result.temperatureCelsius).to.equal(
      initialConditions.temperatureCelsius,
    );
  });

  it("does not mutate the original conditions", () => {
    const original = structuredClone(initialConditions);

    advanceConditions(initialConditions, 3600);

    expect(initialConditions).to.deep.equal(original);
  });

  for (const elapsedSeconds of [
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]) {
    it(`rejects invalid elapsed simulated seconds: ${elapsedSeconds}`, () => {
      expect(() =>
        advanceConditions(initialConditions, elapsedSeconds),
      ).to.throw(
        RangeError,
        "Elapsed simulated seconds must be a finite non-negative number.",
      );
    });
  }
});
