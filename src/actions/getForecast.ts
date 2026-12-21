import { fetchForecast } from "../api/weather.ts";
import { pickCity } from "../presentation/input.ts";
import { printError, printForecast } from "../presentation/output.ts";
import { errorMessage } from "../utils/errors.ts";
import type { City, StoreData, TemperatureUnit } from "../types/index.ts";

export async function showForecastForCity(city: City, unit: TemperatureUnit): Promise<void> {
  try {
    const forecast = await fetchForecast(city, unit);
    printForecast(city, forecast);
  } catch (error) {
    printError(`No se pudo obtener el pronóstico de ${city.name}: ${errorMessage(error)}`);
  }
}

export async function showDefaultForecast(store: StoreData): Promise<void> {
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    printError("No hay ciudad default. Agrega una con la opción 3.");
    return;
  }
  await showForecastForCity(city, store.settings.unit);
}

export async function showForecastForPickedCity(store: StoreData): Promise<void> {
  const picked = pickCity(store, "  Número de la ciudad para el pronóstico: ");
  if (!picked) return;
  await showForecastForCity(picked, store.settings.unit);
}
