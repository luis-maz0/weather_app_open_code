import { isRecord } from "../utils/guards.ts";
import type { Settings, StoreData, TemperatureUnit } from "../types/index.ts";

export function normalizeSettings(raw: unknown): Settings {
  const unit: TemperatureUnit =
    isRecord(raw) && raw.unit === "fahrenheit" ? "fahrenheit" : "celsius";
  return { unit };
}

export function toggleUnitInStore(store: StoreData): StoreData {
  const unit: TemperatureUnit = store.settings.unit === "celsius" ? "fahrenheit" : "celsius";
  return { ...store, settings: { unit } };
}
