import { expect } from "chai";

import { advanceTemperature } from "../src/index.ts";

describe("advanceTemperature", () => {
  const baseInput = {
    currentTemperatureCelsius: 10,
    equilibriumTemperatureCelsius: 30,
    elapsedSimulatedSeconds: 600,
    timeConstantSeconds: 1800,
  };

  it("does not change temperature when elapsed time is zero", () => {
    const result = advanceTemperature({
      ...baseInput,
      elapsedSimulatedSeconds: 0,
    });

    expect(result).to.equal(10);
  });

  it("does not change temperature when already at equilibrium", () => {
    const result = advanceTemperature({
      ...baseInput,
      currentTemperatureCelsius: 30,
    });

    expect(result).to.equal(30);
  });

  it("moves temperature toward equilibrium", () => {
    const result = advanceTemperature(baseInput);

    expect(result).to.be.greaterThan(10);
    expect(result).to.be.lessThan(30);
  });

  it("does not overshoot the equilibrium temperature", () => {
    const result = advanceTemperature({
      ...baseInput,
      elapsedSimulatedSeconds: 100_000,
    });

    expect(result).to.be.greaterThanOrEqual(10);
    expect(result).to.be.lessThanOrEqual(30);
  });

  it("converges toward equilibrium over time", () => {
    const result = advanceTemperature({
      ...baseInput,
      elapsedSimulatedSeconds: 100_000,
    });

    expect(result).to.be.closeTo(30, 0.0000001);
  });

  it("preserves fractional simulated seconds", () => {
    const result = advanceTemperature({
      ...baseInput,
      elapsedSimulatedSeconds: 0.5,
    });

    expect(result).to.be.greaterThan(10);
    expect(result).to.be.lessThan(10.01);
  });

  it("supports cooling toward a lower equilibrium temperature", () => {
    const result = advanceTemperature({
      ...baseInput,
      currentTemperatureCelsius: 30,
      equilibriumTemperatureCelsius: 10,
    });

    expect(result).to.be.lessThan(30);
    expect(result).to.be.greaterThan(10);
  });

  it("produces consistent results when elapsed time is partitioned", () => {
    const singleStep = advanceTemperature({
      ...baseInput,
      elapsedSimulatedSeconds: 600,
    });

    const firstStep = advanceTemperature({
      ...baseInput,
      elapsedSimulatedSeconds: 300,
    });

    const secondStep = advanceTemperature({
      ...baseInput,
      currentTemperatureCelsius: firstStep,
      elapsedSimulatedSeconds: 300,
    });

    expect(secondStep).to.be.closeTo(singleStep, 0.0000000001);
  });

  it("does not mutate the input", () => {
    const input = { ...baseInput };
    const original = { ...input };

    advanceTemperature(input);

    expect(input).to.deep.equal(original);
  });

  for (const temperature of [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]) {
    it(`rejects invalid current temperature: ${temperature}`, () => {
      expect(() =>
        advanceTemperature({
          ...baseInput,
          currentTemperatureCelsius: temperature,
        }),
      ).to.throw(RangeError, "Current temperature must be a finite number.");
    });

    it(`rejects invalid equilibrium temperature: ${temperature}`, () => {
      expect(() =>
        advanceTemperature({
          ...baseInput,
          equilibriumTemperatureCelsius: temperature,
        }),
      ).to.throw(
        RangeError,
        "Equilibrium temperature must be a finite number.",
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
        advanceTemperature({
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
        advanceTemperature({
          ...baseInput,
          timeConstantSeconds: timeConstant,
        }),
      ).to.throw(RangeError, "Time constant must be a finite positive number.");
    });
  }

  it("handles extreme finite temperatures without overflowing", () => {
    const result = advanceTemperature({
      currentTemperatureCelsius: Number.MAX_VALUE,
      equilibriumTemperatureCelsius: -Number.MAX_VALUE,
      elapsedSimulatedSeconds: 1,
      timeConstantSeconds: 1,
    });

    expect(Number.isFinite(result)).to.equal(true);
    expect(result).to.be.within(-Number.MAX_VALUE, Number.MAX_VALUE);
  });

  it("reaches equilibrium when the elapsed-to-response ratio overflows", () => {
    const result = advanceTemperature({
      ...baseInput,
      currentTemperatureCelsius: Number.MAX_VALUE,
      equilibriumTemperatureCelsius: 20,
      elapsedSimulatedSeconds: Number.MAX_VALUE,
      timeConstantSeconds: Number.MIN_VALUE,
    });

    expect(result).to.equal(20);
  });

  it("keeps the result bounded for extreme temperatures with the same sign", () => {
    const result = advanceTemperature({
      ...baseInput,
      currentTemperatureCelsius: Number.MAX_VALUE,
      equilibriumTemperatureCelsius: Number.MAX_VALUE,
    });

    expect(Number.isFinite(result)).to.equal(true);
    expect(result).to.equal(Number.MAX_VALUE);
  });
});
