import { fetchWeather } from "../api/weather.ts";
import { printError, printWeather } from "../presentation/output.ts";
import { errorMessage } from "../utils/errors.ts";
import type { City, StoreData, TemperatureUnit } from "../types/index.ts";

export async function showWeatherForCity(city: City, unit: TemperatureUnit): Promise<void> {
  try {
    const weather = await fetchWeather(city, unit);
    printWeather(city, weather);
  } catch (error) {
    printError(`No se pudo obtener el clima de ${city.name}: ${errorMessage(error)}`);
  }
}

export async function showDefaultCityWeather(store: StoreData): Promise<void> {
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    printError("No hay ciudad default. Agrega una con la opción 3.");
    return;
  }
  await showWeatherForCity(city, store.settings.unit);
}
