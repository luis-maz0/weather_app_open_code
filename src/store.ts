import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { isFiniteNumber, isRecord } from "./guards.ts";
import type { City, StoreData, TemperatureUnit } from "./types.ts";

const CONFIG_DIR_NAME = ".weather-cli";
const CONFIG_FILE_NAME = "config.json";

export function getConfigPath(): string {
  return join(homedir(), CONFIG_DIR_NAME, CONFIG_FILE_NAME);
}

export function emptyStore(): StoreData {
  return { cities: [], defaultCityId: null, settings: { unit: "celsius" } };
}

export function createCityId(name: string, latitude: number, longitude: number): string {
  return `${name.toLowerCase()}:${latitude.toFixed(4)}:${longitude.toFixed(4)}`;
}

export function normalizeStore(raw: unknown): StoreData {
  if (!isRecord(raw)) return emptyStore();

  const cities: City[] = Array.isArray(raw.cities)
    ? raw.cities.flatMap(normalizeCity)
    : [];

  const defaultCityId =
    typeof raw.defaultCityId === "string" &&
    cities.some((city) => city.id === raw.defaultCityId)
      ? raw.defaultCityId
      : null;

  const unit: TemperatureUnit =
    isRecord(raw.settings) && raw.settings.unit === "fahrenheit"
      ? "fahrenheit"
      : "celsius";

  return { cities, defaultCityId, settings: { unit } };
}

function normalizeCity(raw: unknown): City[] {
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

export async function loadStore(path: string = getConfigPath()): Promise<StoreData> {
  try {
    const file = Bun.file(path);
    if (!(await file.exists())) return emptyStore();
    return normalizeStore(await file.json());
  } catch {
    return emptyStore();
  }
}

export async function saveStore(data: StoreData, path: string = getConfigPath()): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await Bun.write(path, `${JSON.stringify(data, null, 2)}\n`);
}
