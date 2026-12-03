/** Renderer-independent environmental domain types. */
export type WeatherCondition = "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";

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
  wind: number;
  temperatureCelsius: number;
}

export interface EnvironmentalInstance {
  id: string;
  environmentId: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  simulatedAt: string;
  conditions: EnvironmentalConditions;
}
