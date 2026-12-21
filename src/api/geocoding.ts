import { GEOCODING_URL } from "../utils/constants.ts";
import { isFiniteNumber, isRecord } from "../utils/guards.ts";
import type { GeocodingResult } from "../types/index.ts";

export function buildGeocodingUrl(name: string): string {
  const params = new URLSearchParams({
    name,
    count: "1",
    language: "es",
    format: "json",
  });
  return `${GEOCODING_URL}?${params.toString()}`;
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
