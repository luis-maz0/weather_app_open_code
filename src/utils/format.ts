import type { City, Forecast, Weather } from "../types/index.ts";

export function formatCityLabel(city: Pick<City, "name" | "admin1" | "country">): string {
  return [city.name, city.admin1, city.country]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(", ");
}

export function formatWeatherParts(
  city: City,
  weather: Weather,
): { place: string; temperature: string; unitLabel: string } {
  return {
    place: formatCityLabel(city),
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

export function formatDayLabel(date: string): string {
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
    place: formatCityLabel(city),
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
