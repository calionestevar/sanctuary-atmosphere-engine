import type {
  EnvironmentalConditions,
  EnvironmentalEventOccurrence,
} from "./index.js";

const validWeatherConditions = [
  "clear",
  "cloudy",
  "rain",
  "storm",
  "snow",
  "fog",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isEnvironmentalConditions(
  value: unknown,
): value is EnvironmentalConditions {
  if (!isRecord(value)) return false;

  return (
    typeof value.timeOfDayMinutes === "number" &&
    Number.isFinite(value.timeOfDayMinutes) &&
    value.timeOfDayMinutes >= 0 &&
    value.timeOfDayMinutes < 1440 &&
    typeof value.weather === "string" &&
    validWeatherConditions.includes(
      value.weather as (typeof validWeatherConditions)[number],
    ) &&
    typeof value.wind === "number" &&
    Number.isFinite(value.wind) &&
    value.wind >= 0 &&
    typeof value.temperatureCelsius === "number" &&
    Number.isFinite(value.temperatureCelsius)
  );
}

export function isEnvironmentalEventOccurrence(
  value: unknown,
): value is EnvironmentalEventOccurrence {
  if (!isRecord(value)) return false;

  return (
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    typeof value.type === "string" &&
    value.type.trim().length > 0 &&
    typeof value.occurredAtSimulatedTimeSeconds === "number" &&
    Number.isFinite(value.occurredAtSimulatedTimeSeconds) &&
    value.occurredAtSimulatedTimeSeconds >= 0 &&
    (value.phenomenonId === undefined ||
      (typeof value.phenomenonId === "string" &&
        value.phenomenonId.trim().length > 0)) &&
    isRecord(value.data)
  );
}
