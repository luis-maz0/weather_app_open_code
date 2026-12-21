import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { CONFIG_DIR_NAME, CONFIG_FILE_NAME } from "../utils/constants.ts";
import { isRecord } from "../utils/guards.ts";
import type { StoreData } from "../types/index.ts";
import { normalizeCities, resolveDefaultCityId } from "./citiesStorage.ts";
import { normalizeSettings } from "./settingsStorage.ts";

export function getConfigPath(): string {
  return join(homedir(), CONFIG_DIR_NAME, CONFIG_FILE_NAME);
}

export function emptyStore(): StoreData {
  return { cities: [], defaultCityId: null, settings: { unit: "celsius" } };
}

export function normalizeStore(raw: unknown): StoreData {
  if (!isRecord(raw)) return emptyStore();

  const cities = normalizeCities(raw.cities);
  const defaultCityId = resolveDefaultCityId(raw.defaultCityId, cities);
  const settings = normalizeSettings(raw.settings);

  return { cities, defaultCityId, settings };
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
