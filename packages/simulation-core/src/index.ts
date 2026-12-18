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
