import { isFiniteNumber, isRecord } from "./guards.ts";
import type { City, GeocodingResult, TemperatureUnit, Weather } from "./types.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export function buildGeocodingUrl(name: string): string {
  const params = new URLSearchParams({
    name,
    count: "1",
    language: "es",
    format: "json",
  });
  return `${GEOCODING_URL}?${params.toString()}`;
}

export function buildForecastUrl(city: City, unit: TemperatureUnit): string {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "temperature_2m",
    temperature_unit: unit,
  });
  return `${FORECAST_URL}?${params.toString()}`;
}

export function formatWeatherParts(
  city: City,
  weather: Weather,
): { place: string; temperature: string; unitLabel: string } {
  const place = [city.name, city.admin1, city.country]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(", ");
  return {
    place,
    temperature: weather.temperature.toFixed(1),
    unitLabel: weather.unitLabel,
  };
}

export function formatWeather(city: City, weather: Weather): string {
  const { place, temperature, unitLabel } = formatWeatherParts(city, weather);
  return `${place}: ${temperature}${unitLabel}`;
}

export async function geocodeCity(name: string): Promise<GeocodingResult | null> {
  const response = await fetch(buildGeocodingUrl(name));
  if (!response.ok) {
    throw new Error(`La geocodificación falló (HTTP ${response.status})`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !Array.isArray(data.results)) return null;

  const first = data.results[0];
  if (!isRecord(first)) return null;

  const { name: foundName, latitude, longitude, country, admin1 } = first;
  if (
    typeof foundName !== "string" ||
    foundName.length === 0 ||
    !isFiniteNumber(latitude) ||
    !isFiniteNumber(longitude)
  ) {
    return null;
  }

  return {
    name: foundName,
    latitude,
    longitude,
    country: typeof country === "string" ? country : "",
    ...(typeof admin1 === "string" ? { admin1 } : {}),
  };
}

export async function fetchWeather(city: City, unit: TemperatureUnit): Promise<Weather> {
  const response = await fetch(buildForecastUrl(city, unit));
  if (!response.ok) {
    throw new Error(`El clima no está disponible (HTTP ${response.status})`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !isRecord(data.current)) {
    throw new Error("Respuesta de clima inválida");
  }

  const temperature = data.current.temperature_2m;
  if (!isFiniteNumber(temperature)) {
    throw new Error("Respuesta de clima inválida");
  }

  const fallbackLabel = unit === "celsius" ? "°C" : "°F";
  const unitLabel =
    isRecord(data.current_units) && typeof data.current_units.temperature_2m === "string"
      ? data.current_units.temperature_2m
      : fallbackLabel;

  return { temperature, unitLabel };
}
