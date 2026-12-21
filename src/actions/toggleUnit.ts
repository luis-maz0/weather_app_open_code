import { printSuccess } from "../presentation/output.ts";
import { toggleUnitInStore } from "../storage/settingsStorage.ts";
import { UNIT_LABELS } from "../utils/constants.ts";
import type { StoreData } from "../types/index.ts";
import { persist } from "./persist.ts";

export async function toggleUnit(store: StoreData): Promise<StoreData> {
  const next = toggleUnitInStore(store);
  const saved = await persist(next, store);
  if (saved === next) {
    printSuccess(`Unidad configurada: ${UNIT_LABELS[saved.settings.unit]}.`);
  }
  return saved;
}
