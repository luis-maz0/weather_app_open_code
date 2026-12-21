import { pickCity } from "../presentation/input.ts";
import { printSuccess } from "../presentation/output.ts";
import { setDefaultCityInStore } from "../storage/citiesStorage.ts";
import { formatCityLabel } from "../utils/format.ts";
import type { StoreData } from "../types/index.ts";
import { persist } from "./persist.ts";

export async function setDefaultCity(store: StoreData): Promise<StoreData> {
  const picked = pickCity(store, "  Número de la ciudad default: ");
  if (!picked) return store;

  const next = setDefaultCityInStore(store, picked.id);
  const saved = await persist(next, store);
  if (saved === next) printSuccess(`Default: ${formatCityLabel(picked)}.`);
  return saved;
}
