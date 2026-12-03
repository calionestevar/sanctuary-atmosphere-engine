import type { EnvironmentalConditions } from "@sanctuary/environment-models";

/** Advance gradual environmental variables by elapsed real time. */
export function advanceConditions(
  current: EnvironmentalConditions,
  elapsedSeconds: number,
  simulatedMinutesPerRealSecond = 1,
): EnvironmentalConditions {
  const elapsed = Math.max(0, elapsedSeconds);
  const rate = Math.max(0, simulatedMinutesPerRealSecond);
  return {
    ...current,
    timeOfDayMinutes: (current.timeOfDayMinutes + elapsed * rate) % 1440,
  };
}
