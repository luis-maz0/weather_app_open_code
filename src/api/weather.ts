import { DAILY_FIELDS, FORECAST_DAYS, FORECAST_URL, UNIT_LABELS } from "../utils/constants.ts";
import { isFiniteNumber, isRecord } from "../utils/guards.ts";
import type { City, DailyForecastDay, Forecast, TemperatureUnit, Weather } from "../types/index.ts";

export function buildForecastUrl(city: City, unit: TemperatureUnit): string {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "temperature_2m",
    temperature_unit: unit,
  });
  return `${FORECAST_URL}?${params.toString()}`;
}

export function buildForecastDaysUrl(city: City, unit: TemperatureUnit): string {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    daily: DAILY_FIELDS,
    forecast_days: String(FORECAST_DAYS),
    timezone: "auto",
    temperature_unit: unit,
  });
  return `${FORECAST_URL}?${params.toString()}`;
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

  const fallbackLabel = UNIT_LABELS[unit];
  const unitLabel =
    isRecord(data.current_units) && typeof data.current_units.temperature_2m === "string"
      ? data.current_units.temperature_2m
      : fallbackLabel;

  return { temperature, unitLabel };
}

function parseNumberArray(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;

  const numbers: number[] = [];
  for (const item of value) {
    if (!isFiniteNumber(item)) return null;
    numbers.push(item);
  }
  return numbers;
}

export async function fetchForecast(city: City, unit: TemperatureUnit): Promise<Forecast> {
  const response = await fetch(buildForecastDaysUrl(city, unit));
  if (!response.ok) {
    throw new Error(`El pronóstico no está disponible (HTTP ${response.status})`);
  }

  const data: unknown = await response.json();
  if (!isRecord(data) || !isRecord(data.daily)) {
    throw new Error("Respuesta de pronóstico inválida");
  }

  const { time, temperature_2m_max, temperature_2m_min, weather_code } = data.daily;
  if (!Array.isArray(time) || time.length === 0 || time.length > FORECAST_DAYS) {
    throw new Error("Respuesta de pronóstico inválida");
  }

  const maxValues = parseNumberArray(temperature_2m_max);
  const minValues = parseNumberArray(temperature_2m_min);
  const codes = parseNumberArray(weather_code);
  if (
    !maxValues ||
    !minValues ||
    !codes ||
    maxValues.length !== time.length ||
    minValues.length !== time.length ||
    codes.length !== time.length
  ) {
    throw new Error("Respuesta de pronóstico inválida");
  }

  const days: DailyForecastDay[] = [];
  for (const [index, date] of time.entries()) {
    const max = maxValues[index];
    const min = minValues[index];
    const code = codes[index];
    if (
      typeof date !== "string" ||
      date.length === 0 ||
      max === undefined ||
      min === undefined ||
      code === undefined
    ) {
      throw new Error("Respuesta de pronóstico inválida");
    }
    days.push({ date, max, min, weatherCode: code });
  }

  const fallbackLabel = UNIT_LABELS[unit];
  const unitLabel =
    isRecord(data.daily_units) && typeof data.daily_units.temperature_2m_max === "string"
      ? data.daily_units.temperature_2m_max
      : fallbackLabel;

  return { days, unitLabel };
}
