import type {
  EnvironmentalConditions,
  EnvironmentalEventOccurrence,
  WeatherCondition,
} from "@sanctuary/environment-models";

/**
 * Advances environmental conditions by a duration of simulated time.
 *
 * elapsedSimulatedSeconds is expressed in simulated seconds, independent
 * of the real-time clock or the instance's time rate.
 */
export function advanceConditions(
  current: EnvironmentalConditions,
  elapsedSimulatedSeconds: number,
): EnvironmentalConditions {
  if (
    !Number.isFinite(elapsedSimulatedSeconds) ||
    elapsedSimulatedSeconds < 0
  ) {
    throw new RangeError(
      "Elapsed simulated seconds must be a finite non-negative number.",
    );
  }

  const simulatedMinutesElapsed = elapsedSimulatedSeconds / 60;

  return {
    ...current,
    timeOfDayMinutes:
      (current.timeOfDayMinutes + simulatedMinutesElapsed) % 1440,
  };
}

/**
 * Advances a scalar value toward an equilibrium value using first-order
 * exponential relaxation.
 *
 * All durations are expressed in simulated seconds.
 *
 * This is an internal numerical primitive. Domain-specific validation
 * must be performed by the calling process.
 */
function advanceExponentialRelaxation(
  currentValue: number,
  equilibriumValue: number,
  elapsedSimulatedSeconds: number,
  timeConstantSeconds: number,
): number {
  if (
    !Number.isFinite(elapsedSimulatedSeconds) ||
    elapsedSimulatedSeconds < 0
  ) {
    throw new RangeError(
      "Elapsed simulated seconds must be a finite non-negative number.",
    );
  }

  if (!Number.isFinite(timeConstantSeconds) || timeConstantSeconds <= 0) {
    throw new RangeError("Time constant must be a finite positive number.");
  }

  if (elapsedSimulatedSeconds === 0 || currentValue === equilibriumValue) {
    return currentValue;
  }

  const decay = Math.exp(-elapsedSimulatedSeconds / timeConstantSeconds);

  return currentValue * decay + equilibriumValue * (1 - decay);
}

/**
 * Inputs for deterministic ambient temperature evolution.
 *
 * All durations are expressed in simulated seconds.
 */
export interface TemperatureProcessInput {
  currentTemperatureCelsius: number;
  equilibriumTemperatureCelsius: number;
  elapsedSimulatedSeconds: number;
  timeConstantSeconds: number;
}

/**
 * Advances simulated temperature toward an equilibrium temperature
 * using first-order exponential relaxation.
 *
 * The equilibrium temperature is supplied by the caller. This function
 * does not acquire external observations or determine environmental targets.
 */
export function advanceTemperature(input: TemperatureProcessInput): number {
  const {
    currentTemperatureCelsius,
    equilibriumTemperatureCelsius,
    elapsedSimulatedSeconds,
    timeConstantSeconds,
  } = input;

  if (!Number.isFinite(currentTemperatureCelsius)) {
    throw new RangeError("Current temperature must be a finite number.");
  }

  if (!Number.isFinite(equilibriumTemperatureCelsius)) {
    throw new RangeError("Equilibrium temperature must be a finite number.");
  }

  return advanceExponentialRelaxation(
    currentTemperatureCelsius,
    equilibriumTemperatureCelsius,
    elapsedSimulatedSeconds,
    timeConstantSeconds,
  );
}

/**
 * Inputs for deterministic wind-speed evolution.
 *
 * Wind speeds are expressed in meters per second (m/s).
 * All durations are expressed in simulated seconds.
 */
export interface WindProcessInput {
  currentWindSpeedMetersPerSecond: number;
  equilibriumWindSpeedMetersPerSecond: number;
  elapsedSimulatedSeconds: number;
  timeConstantSeconds: number;
}

/**
 * Advances simulated wind speed toward an equilibrium wind speed
 * using first-order exponential relaxation.
 *
 * The equilibrium wind speed is supplied by the caller. This function
 * does not acquire external observations or determine environmental targets.
 */
export function advanceWind(input: WindProcessInput): number {
  const {
    currentWindSpeedMetersPerSecond,
    equilibriumWindSpeedMetersPerSecond,
    elapsedSimulatedSeconds,
    timeConstantSeconds,
  } = input;

  if (
    !Number.isFinite(currentWindSpeedMetersPerSecond) ||
    currentWindSpeedMetersPerSecond < 0
  ) {
    throw new RangeError(
      "Current wind speed must be a finite non-negative number.",
    );
  }

  if (
    !Number.isFinite(equilibriumWindSpeedMetersPerSecond) ||
    equilibriumWindSpeedMetersPerSecond < 0
  ) {
    throw new RangeError(
      "Equilibrium wind speed must be a finite non-negative number.",
    );
  }

  return advanceExponentialRelaxation(
    currentWindSpeedMetersPerSecond,
    equilibriumWindSpeedMetersPerSecond,
    elapsedSimulatedSeconds,
    timeConstantSeconds,
  );
}

const validWeatherConditions: readonly WeatherCondition[] = [
  "clear",
  "cloudy",
  "rain",
  "storm",
  "snow",
  "fog",
];

function isWeatherCondition(value: unknown): value is WeatherCondition {
  return (
    typeof value === "string" &&
    validWeatherConditions.includes(value as WeatherCondition)
  );
}

/**
 * Event-specific data describing a discrete weather transition.
 */
export interface WeatherTransitionEventData {
  readonly previousWeather: WeatherCondition;
  readonly currentWeather: WeatherCondition;
}

/**
 * Inputs for recording a deterministic weather-transition occurrence.
 *
 * The caller determines that the transition has occurred and supplies
 * its identity and absolute simulated-time coordinate.
 */
export interface WeatherTransitionOccurrenceInput {
  readonly id: string;
  readonly previousWeather: WeatherCondition;
  readonly currentWeather: WeatherCondition;
  readonly occurredAtSimulatedTimeSeconds: number;
}

/**
 * Records an already-determined weather transition.
 *
 * Returns null when the weather condition is unchanged. This operation
 * does not schedule, generate, or evolve weather behavior.
 */
export function createWeatherTransitionOccurrence(
  input: WeatherTransitionOccurrenceInput,
): EnvironmentalEventOccurrence<
  "weather-transition",
  WeatherTransitionEventData
> | null {
  const {
    id,
    previousWeather,
    currentWeather,
    occurredAtSimulatedTimeSeconds,
  } = input;

  if (typeof id !== "string" || id.trim().length === 0) {
    throw new TypeError("Occurrence ID must be a non-empty string.");
  }

  if (!isWeatherCondition(previousWeather)) {
    throw new TypeError("Previous weather must be a valid weather condition.");
  }

  if (!isWeatherCondition(currentWeather)) {
    throw new TypeError("Current weather must be a valid weather condition.");
  }

  if (
    !Number.isFinite(occurredAtSimulatedTimeSeconds) ||
    occurredAtSimulatedTimeSeconds < 0
  ) {
    throw new RangeError(
      "Occurrence simulated time must be a finite non-negative number.",
    );
  }

  if (previousWeather === currentWeather) {
    return null;
  }

  return {
    id,
    type: "weather-transition",
    occurredAtSimulatedTimeSeconds,
    data: {
      previousWeather,
      currentWeather,
    },
  };
}
