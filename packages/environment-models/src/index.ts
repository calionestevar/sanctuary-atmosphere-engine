/** Renderer-independent environmental domain types. */
export type WeatherCondition =
  "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";

export type EnvironmentalInstanceStatus = "active" | "retired";

export interface EnvironmentDefinition {
  id: string;
  name: string;
  description: string;
  schemaVersion: 1;
}

export interface EnvironmentalConditions {
  /** Minutes after local midnight in the instance's simulated day. */
  timeOfDayMinutes: number;
  weather: WeatherCondition;
  /** Wind speed in meters per second (m/s). */
  wind: number;
  /** Temperature in degrees Celsius. */
  temperatureCelsius: number;
}

export interface EnvironmentalInstance {
  id: string;
  environmentId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  status: EnvironmentalInstanceStatus;

  /** Real-world timestamp when the instance was retired; null while active. */
  retiredAt: string | null;

  /** Timestamp of the latest simulated-time update. */
  simulatedAt: string;

  /** Simulated seconds per real second. 1 = real time, 60 = 60x. */
  timeRate: number;

  /** Whether simulation time is intentionally paused. */
  paused: boolean;

  /** Real-world timestamp used to calculate elapsed time. */
  lastAdvancedAt: string;

  conditions: EnvironmentalConditions;
}

export { isEnvironmentalConditions } from "./validation.js";
