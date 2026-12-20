import { expect } from "chai";

import { advanceWind } from "../src/index.ts";

describe("advanceWind", () => {
  const baseInput = {
    currentWindSpeedMetersPerSecond: 5,
    equilibriumWindSpeedMetersPerSecond: 15,
    elapsedSimulatedSeconds: 600,
    timeConstantSeconds: 1800,
  };

  it("does not change wind speed when elapsed time is zero", () => {
    const result = advanceWind({
      ...baseInput,
      elapsedSimulatedSeconds: 0,
    });

    expect(result).to.equal(5);
  });

  it("does not change wind speed when already at equilibrium", () => {
    const result = advanceWind({
      ...baseInput,
      currentWindSpeedMetersPerSecond: 15,
    });

    expect(result).to.equal(15);
  });

  it("moves wind speed toward equilibrium", () => {
    const result = advanceWind(baseInput);

    expect(result).to.be.greaterThan(5);
    expect(result).to.be.lessThan(15);
  });

  it("does not overshoot equilibrium", () => {
    const result = advanceWind({
      ...baseInput,
      elapsedSimulatedSeconds: 100_000,
    });

    expect(result).to.be.within(5, 15);
  });

  it("converges toward equilibrium over time", () => {
    const result = advanceWind({
      ...baseInput,
      elapsedSimulatedSeconds: 100_000,
    });

    expect(result).to.be.closeTo(15, 0.0000001);
  });

  it("supports decreasing wind speed", () => {
    const result = advanceWind({
      ...baseInput,
      currentWindSpeedMetersPerSecond: 15,
      equilibriumWindSpeedMetersPerSecond: 5,
    });

    expect(result).to.be.lessThan(15);
    expect(result).to.be.greaterThan(5);
  });

  it("supports convergence toward calm conditions", () => {
    const result = advanceWind({
      ...baseInput,
      equilibriumWindSpeedMetersPerSecond: 0,
      elapsedSimulatedSeconds: 100_000,
    });

    expect(result).to.be.closeTo(0, 0.0000001);
    expect(result).to.be.greaterThanOrEqual(0);
  });

  it("preserves fractional simulated seconds", () => {
    const result = advanceWind({
      ...baseInput,
      elapsedSimulatedSeconds: 0.5,
    });

    expect(result).to.be.greaterThan(5);
    expect(result).to.be.lessThan(5.01);
  });

  it("produces consistent results when elapsed time is partitioned", () => {
    const singleStep = advanceWind({
      ...baseInput,
      elapsedSimulatedSeconds: 600,
    });

    const firstStep = advanceWind({
      ...baseInput,
      elapsedSimulatedSeconds: 300,
    });

    const secondStep = advanceWind({
      ...baseInput,
      currentWindSpeedMetersPerSecond: firstStep,
      elapsedSimulatedSeconds: 300,
    });

    expect(secondStep).to.be.closeTo(singleStep, 0.0000000001);
  });

  it("does not mutate the input", () => {
    const input = { ...baseInput };
    const original = { ...input };

    advanceWind(input);

    expect(input).to.deep.equal(original);
  });

  for (const speed of [
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]) {
    it(`rejects invalid current wind speed: ${speed}`, () => {
      expect(() =>
        advanceWind({
          ...baseInput,
          currentWindSpeedMetersPerSecond: speed,
        }),
      ).to.throw(
        RangeError,
        "Current wind speed must be a finite non-negative number.",
      );
    });

    it(`rejects invalid equilibrium wind speed: ${speed}`, () => {
      expect(() =>
        advanceWind({
          ...baseInput,
          equilibriumWindSpeedMetersPerSecond: speed,
        }),
      ).to.throw(
        RangeError,
        "Equilibrium wind speed must be a finite non-negative number.",
      );
    });
  }

  for (const elapsedSeconds of [
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]) {
    it(`rejects invalid elapsed simulated seconds: ${elapsedSeconds}`, () => {
      expect(() =>
        advanceWind({
          ...baseInput,
          elapsedSimulatedSeconds: elapsedSeconds,
        }),
      ).to.throw(
        RangeError,
        "Elapsed simulated seconds must be a finite non-negative number.",
      );
    });
  }

  for (const timeConstant of [
    0,
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]) {
    it(`rejects invalid time constant: ${timeConstant}`, () => {
      expect(() =>
        advanceWind({
          ...baseInput,
          timeConstantSeconds: timeConstant,
        }),
      ).to.throw(RangeError, "Time constant must be a finite positive number.");
    });
  }

  it("handles extreme finite wind speeds without overflowing", () => {
    const result = advanceWind({
      currentWindSpeedMetersPerSecond: Number.MAX_VALUE,
      equilibriumWindSpeedMetersPerSecond: 0,
      elapsedSimulatedSeconds: 1,
      timeConstantSeconds: 1,
    });

    expect(Number.isFinite(result)).to.equal(true);
    expect(result).to.be.within(0, Number.MAX_VALUE);
  });

  it("reaches equilibrium when the elapsed-to-response ratio overflows", () => {
    const result = advanceWind({
      ...baseInput,
      currentWindSpeedMetersPerSecond: Number.MAX_VALUE,
      equilibriumWindSpeedMetersPerSecond: 10,
      elapsedSimulatedSeconds: Number.MAX_VALUE,
      timeConstantSeconds: Number.MIN_VALUE,
    });

    expect(result).to.equal(10);
  });

  it("preserves extreme wind speed exactly when already at equilibrium", () => {
    const result = advanceWind({
      ...baseInput,
      currentWindSpeedMetersPerSecond: Number.MAX_VALUE,
      equilibriumWindSpeedMetersPerSecond: Number.MAX_VALUE,
    });

    expect(result).to.equal(Number.MAX_VALUE);
  });
});
