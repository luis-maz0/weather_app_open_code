import { geocodeCity } from "../api/geocoding.ts";
import { askCityName } from "../presentation/input.ts";
import { printError, printSuccess } from "../presentation/output.ts";
import { addCityToStore, createCityId } from "../storage/citiesStorage.ts";
import { errorMessage } from "../utils/errors.ts";
import { formatCityLabel } from "../utils/format.ts";
import type { City, StoreData } from "../types/index.ts";
import { persist } from "./persist.ts";

export async function addCity(store: StoreData): Promise<StoreData> {
  const name = askCityName();
  if (!name) {
    printError("No ingresaste ningún nombre.");
    return store;
  }

  try {
    const found = await geocodeCity(name);
    if (!found) {
      printError(`No se encontró "${name}".`);
      return store;
    }

    const city: City = {
      id: createCityId(found.name, found.latitude, found.longitude),
      name: found.name,
      latitude: found.latitude,
      longitude: found.longitude,
      country: found.country,
      ...(found.admin1 ? { admin1: found.admin1 } : {}),
    };

    if (store.cities.some((item) => item.id === city.id)) {
      printError(`${formatCityLabel(city)} ya está registrada.`);
      return store;
    }

    const isFirst = store.cities.length === 0;
    const next = addCityToStore(store, city);

    const saved = await persist(next, store);
    if (saved === next) {
      const suffix = isFirst ? " Es la ciudad default." : "";
      printSuccess(`Agregada ${formatCityLabel(city)}.${suffix}`);
    }
    return saved;
  } catch (error) {
    printError(`Error al buscar la ciudad: ${errorMessage(error)}`);
    return store;
  }
}
