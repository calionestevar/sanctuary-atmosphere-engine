import type { EnvironmentalConditions } from "@sanctuary/environment-models";

/**
 * Advances environmental conditions by a period of real time.
 *
 * timeRate is a multiplier relative to real time:
 * - 60 = one simulated minute per real second
 * - 1 = one simulated minute per real minute
 * - 1440 = one simulated day per real minute
 */
export function advanceConditions(
  current: EnvironmentalConditions,
  elapsedSeconds: number,
  timeRate = 60,
): EnvironmentalConditions {
  const elapsed = Math.max(0, elapsedSeconds);
  const rate = Math.max(0, timeRate);

  const simulatedMinutesElapsed = (elapsed * rate) / 60;

  return {
    ...current,
    timeOfDayMinutes:
      (current.timeOfDayMinutes + simulatedMinutesElapsed) % 1440,
  };
}
