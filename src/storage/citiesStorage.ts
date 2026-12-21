import { isFiniteNumber, isRecord } from "../utils/guards.ts";
import type { City, StoreData } from "../types/index.ts";

export function createCityId(name: string, latitude: number, longitude: number): string {
  return `${name.toLowerCase()}:${latitude.toFixed(4)}:${longitude.toFixed(4)}`;
}

export function normalizeCity(raw: unknown): City[] {
  if (!isRecord(raw)) return [];
  const { id, name, latitude, longitude, country, admin1 } = raw;

  if (
    typeof id !== "string" ||
    id.length === 0 ||
    typeof name !== "string" ||
    name.length === 0 ||
    !isFiniteNumber(latitude) ||
    !isFiniteNumber(longitude)
  ) {
    return [];
  }

  return [
    {
      id,
      name,
      latitude,
      longitude,
      country: typeof country === "string" ? country : "",
      ...(typeof admin1 === "string" ? { admin1 } : {}),
    },
  ];
}

export function normalizeCities(raw: unknown): City[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(normalizeCity);
}

export function resolveDefaultCityId(raw: unknown, cities: City[]): string | null {
  return typeof raw === "string" && cities.some((city) => city.id === raw) ? raw : null;
}

export function addCityToStore(store: StoreData, city: City): StoreData {
  if (store.cities.some((item) => item.id === city.id)) return store;

  const isFirst = store.cities.length === 0;
  return {
    ...store,
    cities: [...store.cities, city],
    defaultCityId: isFirst ? city.id : store.defaultCityId,
  };
}

export function removeCityFromStore(store: StoreData, cityId: string): StoreData {
  const remaining = store.cities.filter((city) => city.id !== cityId);
  return {
    ...store,
    cities: remaining,
    defaultCityId:
      store.defaultCityId === cityId ? (remaining[0]?.id ?? null) : store.defaultCityId,
  };
}

export function setDefaultCityInStore(store: StoreData, cityId: string): StoreData {
  return { ...store, defaultCityId: cityId };
}
