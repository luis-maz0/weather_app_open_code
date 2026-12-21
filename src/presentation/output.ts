import { paintError, paintSuccess, paintTemperature } from "../utils/colors.ts";
import { formatCityLabel, formatForecastParts, formatWeatherParts } from "../utils/format.ts";
import type { City, Forecast, Weather } from "../types/index.ts";

export function printError(message: string): void {
  console.log(`  ${paintError(message)}`);
}

export function printSuccess(message: string): void {
  console.log(`  ${paintSuccess(message)}`);
}

export function printGoodbye(): void {
  console.log(`\n${paintSuccess("¡Hasta luego!")}`);
}

export function printWeather(city: City, weather: Weather): void {
  const { place, temperature, unitLabel } = formatWeatherParts(city, weather);
  console.log(`  ${place}: ${paintTemperature(`${temperature}${unitLabel}`)}`);
}

export function printForecast(city: City, forecast: Forecast): void {
  const { place, unitLabel, days } = formatForecastParts(city, forecast);
  console.log(`  ${place}`);
  for (const day of days) {
    const max = paintTemperature(`${day.max}${unitLabel}`);
    const min = paintTemperature(`${day.min}${unitLabel}`);
    console.log(`    ${day.label}: ${max} / ${min} — ${day.condition}`);
  }
}

export function printCityList(cities: City[]): void {
  console.log("  Ciudades:");
  cities.forEach((city, index) => {
    console.log(`    ${index + 1}. ${formatCityLabel(city)}`);
  });
}
