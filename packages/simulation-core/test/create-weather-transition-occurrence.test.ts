import { expect } from "chai";

import type { WeatherCondition } from "@sanctuary/environment-models";

import { createWeatherTransitionOccurrence } from "../src/index.ts";

describe("createWeatherTransitionOccurrence", () => {
  const baseInput = {
    id: "weather-transition-001",
    previousWeather: "cloudy" as WeatherCondition,
    currentWeather: "rain" as WeatherCondition,
    occurredAtSimulatedTimeSeconds: 12_345,
  };

  it("records a weather transition as an environmental event occurrence", () => {
    const result = createWeatherTransitionOccurrence(baseInput);

    expect(result).to.deep.equal({
      id: "weather-transition-001",
      type: "weather-transition",
      occurredAtSimulatedTimeSeconds: 12_345,
      data: {
        previousWeather: "cloudy",
        currentWeather: "rain",
      },
    });
  });

  it("records the absolute simulated-time coordinate of the transition", () => {
    const result = createWeatherTransitionOccurrence({
      ...baseInput,
      occurredAtSimulatedTimeSeconds: 0,
    });

    expect(result?.occurredAtSimulatedTimeSeconds).to.equal(0);
  });

  it("returns null when the weather condition is unchanged", () => {
    const result = createWeatherTransitionOccurrence({
      ...baseInput,
      currentWeather: baseInput.previousWeather,
    });

    expect(result).to.equal(null);
  });

  it("supports transitions between different valid weather conditions", () => {
    const transitions: Array<[WeatherCondition, WeatherCondition]> = [
      ["clear", "cloudy"],
      ["cloudy", "rain"],
      ["rain", "storm"],
      ["storm", "clear"],
      ["clear", "snow"],
      ["snow", "fog"],
      ["fog", "clear"],
    ];

    for (const [previousWeather, currentWeather] of transitions) {
      const result = createWeatherTransitionOccurrence({
        ...baseInput,
        previousWeather,
        currentWeather,
      });

      expect(result?.data).to.deep.equal({
        previousWeather,
        currentWeather,
      });
    }
  });

  it("produces identical results for identical inputs", () => {
    const first = createWeatherTransitionOccurrence(baseInput);
    const second = createWeatherTransitionOccurrence(baseInput);

    expect(second).to.deep.equal(first);
  });

  it("does not mutate the input", () => {
    const input = { ...baseInput };
    const original = { ...input };

    createWeatherTransitionOccurrence(input);

    expect(input).to.deep.equal(original);
  });

  for (const id of ["", " ", "\t"]) {
    it(`rejects an empty occurrence ID: ${JSON.stringify(id)}`, () => {
      expect(() =>
        createWeatherTransitionOccurrence({
          ...baseInput,
          id,
        }),
      ).to.throw(TypeError, "Occurrence ID must be a non-empty string.");
    });
  }

  it("rejects an invalid previous weather condition", () => {
    expect(() =>
      createWeatherTransitionOccurrence({
        ...baseInput,
        previousWeather: "hail" as WeatherCondition,
      }),
    ).to.throw(
      TypeError,
      "Previous weather must be a valid weather condition.",
    );
  });

  it("rejects an invalid current weather condition", () => {
    expect(() =>
      createWeatherTransitionOccurrence({
        ...baseInput,
        currentWeather: "hail" as WeatherCondition,
      }),
    ).to.throw(TypeError, "Current weather must be a valid weather condition.");
  });

  for (const timestamp of [
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]) {
    it(`rejects an invalid simulated-time coordinate: ${timestamp}`, () => {
      expect(() =>
        createWeatherTransitionOccurrence({
          ...baseInput,
          occurredAtSimulatedTimeSeconds: timestamp,
        }),
      ).to.throw(
        RangeError,
        "Occurrence simulated time must be a finite non-negative number.",
      );
    });
  }

  it("validates inputs even when the weather condition is unchanged", () => {
    expect(() =>
      createWeatherTransitionOccurrence({
        ...baseInput,
        currentWeather: baseInput.previousWeather,
        occurredAtSimulatedTimeSeconds: -1,
      }),
    ).to.throw(
      RangeError,
      "Occurrence simulated time must be a finite non-negative number.",
    );
  });
});
