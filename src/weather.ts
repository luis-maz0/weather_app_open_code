import { isFiniteNumber, isRecord } from "./guards.ts";
import type {
  City,
  DailyForecastDay,
  Forecast,
  GeocodingResult,
  TemperatureUnit,
  Weather,
} from "./types.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const DAILY_FIELDS = "temperature_2m_max,temperature_2m_min,weather_code";
const FORECAST_DAYS = 7;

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

function formatPlace(city: City): string {
  return [city.name, city.admin1, city.country]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(", ");
}

export function formatWeatherParts(
  city: City,
  weather: Weather,
): { place: string; temperature: string; unitLabel: string } {
  return {
    place: formatPlace(city),
    temperature: weather.temperature.toFixed(1),
    unitLabel: weather.unitLabel,
  };
}

export function formatWeather(city: City, weather: Weather): string {
  const { place, temperature, unitLabel } = formatWeatherParts(city, weather);
  return `${place}: ${temperature}${unitLabel}`;
}

export function describeWeatherCode(code: number): string {
  const descriptions: Record<number, string> = {
    0: "Despejado",
    1: "Principalmente despejado",
    2: "Parcialmente nublado",
    3: "Nublado",
    45: "Niebla",
    48: "Niebla con escarcha",
    51: "Llovizna ligera",
    53: "Llovizna",
    55: "Llovizna intensa",
    56: "Llovizna congelante ligera",
    57: "Llovizna congelante intensa",
    61: "Lluvia ligera",
    63: "Lluvia",
    65: "Lluvia intensa",
    66: "Lluvia congelante ligera",
    67: "Lluvia congelante intensa",
    71: "Nieve ligera",
    73: "Nieve",
    75: "Nieve intensa",
    77: "Granos de nieve",
    80: "Chubascos ligeros",
    81: "Chubascos",
    82: "Chubascos intensos",
    85: "Chubascos de nieve ligeros",
    86: "Chubascos de nieve intensos",
    95: "Tormenta eléctrica",
    96: "Tormenta con granizo ligero",
    99: "Tormenta con granizo intenso",
  };
  return descriptions[code] ?? "Condición desconocida";
}

function formatDayLabel(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;

  const formatted = new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parsed);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatForecastParts(
  city: City,
  forecast: Forecast,
): {
  place: string;
  unitLabel: string;
  days: { label: string; max: string; min: string; condition: string }[];
} {
  return {
    place: formatPlace(city),
    unitLabel: forecast.unitLabel,
    days: forecast.days.map((day) => ({
      label: formatDayLabel(day.date),
      max: day.max.toFixed(1),
      min: day.min.toFixed(1),
      condition: describeWeatherCode(day.weatherCode),
    })),
  };
}

export function formatForecast(city: City, forecast: Forecast): string {
  const { place, unitLabel, days } = formatForecastParts(city, forecast);
  return [
    place,
    ...days.map(
      (day) =>
        `  ${day.label}: ${day.max}${unitLabel} / ${day.min}${unitLabel} — ${day.condition}`,
    ),
  ].join("\n");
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

  const fallbackLabel = unit === "celsius" ? "°C" : "°F";
  const unitLabel =
    isRecord(data.daily_units) && typeof data.daily_units.temperature_2m_max === "string"
      ? data.daily_units.temperature_2m_max
      : fallbackLabel;

  return { days, unitLabel };
}
