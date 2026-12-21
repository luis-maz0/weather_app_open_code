import { printError } from "../presentation/output.ts";
import type { StoreData } from "../types/index.ts";
import { showWeatherForCity } from "./getWeather.ts";

export async function showAllCitiesWeather(store: StoreData): Promise<void> {
  if (store.cities.length === 0) {
    printError("No hay ciudades registradas. Agrega una con la opción 3.");
    return;
  }
  for (const city of store.cities) {
    await showWeatherForCity(city, store.settings.unit);
  }
}
