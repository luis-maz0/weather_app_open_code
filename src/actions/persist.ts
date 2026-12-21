import { saveStore } from "../storage/store.ts";
import { errorMessage } from "../utils/errors.ts";
import { printError } from "../presentation/output.ts";
import type { StoreData } from "../types/index.ts";

export async function persist(next: StoreData, current: StoreData): Promise<StoreData> {
  try {
    await saveStore(next);
    return next;
  } catch (error) {
    printError(`No se pudo guardar la configuración: ${errorMessage(error)}`);
    return current;
  }
}
