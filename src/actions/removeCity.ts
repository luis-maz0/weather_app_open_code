import { pickCity } from "../presentation/input.ts";
import { printSuccess } from "../presentation/output.ts";
import { removeCityFromStore } from "../storage/citiesStorage.ts";
import type { StoreData } from "../types/index.ts";
import { persist } from "./persist.ts";

export async function removeCity(store: StoreData): Promise<StoreData> {
  const picked = pickCity(store, "  Número de la ciudad a eliminar: ");
  if (!picked) return store;

  const next = removeCityFromStore(store, picked.id);
  const saved = await persist(next, store);
  if (saved === next) printSuccess(`Eliminada ${picked.name}.`);
  return saved;
}
