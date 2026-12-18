import type { EnvironmentalConditions } from "@sanctuary/environment-models";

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

  if (
    elapsedSimulatedSeconds === 0 ||
    currentTemperatureCelsius === equilibriumTemperatureCelsius
  ) {
    return currentTemperatureCelsius;
  }

  const decay = Math.exp(-elapsedSimulatedSeconds / timeConstantSeconds);

  return (
    currentTemperatureCelsius * decay +
    equilibriumTemperatureCelsius * (1 - decay)
  );
}
