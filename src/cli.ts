import { paintError, paintMenu, paintSuccess, paintTemperature } from "./colors.ts";
import { createCityId, loadStore, saveStore } from "./store.ts";
import type { City, StoreData, TemperatureUnit } from "./types.ts";
import {
  fetchForecast,
  fetchWeather,
  formatForecastParts,
  formatWeatherParts,
  geocodeCity,
} from "./weather.ts";

export function renderMenu(store: StoreData): string {
  const unitLabel = store.settings.unit === "celsius" ? "°C" : "°F";
  return [
    "════════════════════════════════════════",
    "         WEATHER CLI",
    "════════════════════════════════════════",
    "  1. Clima de ciudad default",
    `  2. Clima de todas las ciudades (${store.cities.length})`,
    "  3. Buscar y agregar ciudad",
    "  4. Eliminar ciudad",
    "  5. Establecer ciudad default",
    "  6. Pronóstico 7 días (ciudad default)",
    "  7. Pronóstico 7 días (elegir ciudad)",
    `  8. Ajustes (${unitLabel})`,
    "  9. Salir",
    "════════════════════════════════════════",
  ].join("\n");
}

export async function runCli(): Promise<void> {
  let store = await loadStore();

  while (true) {
    console.log();
    console.log(paintMenu(renderMenu(store)));

    const answer = prompt("  Selecciona una opción: ");
    if (answer === null) {
      printGoodbye();
      return;
    }

    switch (answer.trim()) {
      case "1":
        await showDefaultCity(store);
        break;
      case "2":
        await showAllCities(store);
        break;
      case "3":
        store = await addCity(store);
        break;
      case "4":
        store = await removeCity(store);
        break;
      case "5":
        store = await setDefaultCity(store);
        break;
      case "6":
        await showDefaultForecast(store);
        break;
      case "7":
        await showForecastForCity(store);
        break;
      case "8":
        store = await toggleUnit(store);
        break;
      case "9":
        printGoodbye();
        return;
      default:
        console.log(`  ${paintError("Opción inválida. Intenta de nuevo.")}`);
    }
  }
}

function printGoodbye(): void {
  console.log(`\n${paintSuccess("¡Hasta luego!")}`);
}

function cityLabel(city: City): string {
  return [city.name, city.admin1, city.country]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(", ");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function persist(next: StoreData, current: StoreData): Promise<StoreData> {
  try {
    await saveStore(next);
    return next;
  } catch (error) {
    console.log(`  ${paintError(`No se pudo guardar la configuración: ${errorMessage(error)}`)}`);
    return current;
  }
}

async function printWeather(city: City, unit: TemperatureUnit): Promise<void> {
  try {
    const weather = await fetchWeather(city, unit);
    const { place, temperature, unitLabel } = formatWeatherParts(city, weather);
    console.log(`  ${place}: ${paintTemperature(`${temperature}${unitLabel}`)}`);
  } catch (error) {
    console.log(
      `  ${paintError(`No se pudo obtener el clima de ${city.name}: ${errorMessage(error)}`)}`,
    );
  }
}

async function showDefaultCity(store: StoreData): Promise<void> {
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    console.log(`  ${paintError("No hay ciudad default. Agrega una con la opción 3.")}`);
    return;
  }
  await printWeather(city, store.settings.unit);
}

async function showAllCities(store: StoreData): Promise<void> {
  if (store.cities.length === 0) {
    console.log(`  ${paintError("No hay ciudades registradas. Agrega una con la opción 3.")}`);
    return;
  }
  for (const city of store.cities) {
    await printWeather(city, store.settings.unit);
  }
}

async function printForecast(city: City, unit: TemperatureUnit): Promise<void> {
  try {
    const forecast = await fetchForecast(city, unit);
    const { place, unitLabel, days } = formatForecastParts(city, forecast);
    console.log(`  ${place}`);
    for (const day of days) {
      const max = paintTemperature(`${day.max}${unitLabel}`);
      const min = paintTemperature(`${day.min}${unitLabel}`);
      console.log(`    ${day.label}: ${max} / ${min} — ${day.condition}`);
    }
  } catch (error) {
    console.log(
      `  ${paintError(`No se pudo obtener el pronóstico de ${city.name}: ${errorMessage(error)}`)}`,
    );
  }
}

async function showDefaultForecast(store: StoreData): Promise<void> {
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    console.log(`  ${paintError("No hay ciudad default. Agrega una con la opción 3.")}`);
    return;
  }
  await printForecast(city, store.settings.unit);
}

async function showForecastForCity(store: StoreData): Promise<void> {
  const picked = pickCity(store, "  Número de la ciudad para el pronóstico: ");
  if (!picked) return;
  await printForecast(picked, store.settings.unit);
}

async function addCity(store: StoreData): Promise<StoreData> {
  const answer = prompt("  Nombre de la ciudad: ");
  const name = (answer ?? "").trim();
  if (!name) {
    console.log(`  ${paintError("No ingresaste ningún nombre.")}`);
    return store;
  }

  try {
    const found = await geocodeCity(name);
    if (!found) {
      console.log(`  ${paintError(`No se encontró "${name}".`)}`);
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
      console.log(`  ${paintError(`${cityLabel(city)} ya está registrada.`)}`);
      return store;
    }

    const isFirst = store.cities.length === 0;
    const next: StoreData = {
      ...store,
      cities: [...store.cities, city],
      defaultCityId: isFirst ? city.id : store.defaultCityId,
    };

    const saved = await persist(next, store);
    if (saved === next) {
      const suffix = isFirst ? " Es la ciudad default." : "";
      console.log(`  ${paintSuccess(`Agregada ${cityLabel(city)}.${suffix}`)}`);
    }
    return saved;
  } catch (error) {
    console.log(`  ${paintError(`Error al buscar la ciudad: ${errorMessage(error)}`)}`);
    return store;
  }
}

function pickCity(store: StoreData, question: string): City | null {
  if (store.cities.length === 0) {
    console.log(`  ${paintError("No hay ciudades registradas.")}`);
    return null;
  }

  console.log("  Ciudades:");
  store.cities.forEach((city, index) => {
    console.log(`    ${index + 1}. ${cityLabel(city)}`);
  });

  const answer = prompt(question);
  const index = Number((answer ?? "").trim()) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= store.cities.length) {
    console.log(`  ${paintError("Selección inválida.")}`);
    return null;
  }
  return store.cities[index] ?? null;
}

async function removeCity(store: StoreData): Promise<StoreData> {
  const picked = pickCity(store, "  Número de la ciudad a eliminar: ");
  if (!picked) return store;

  const remaining = store.cities.filter((city) => city.id !== picked.id);
  const next: StoreData = {
    ...store,
    cities: remaining,
    defaultCityId:
      store.defaultCityId === picked.id ? (remaining[0]?.id ?? null) : store.defaultCityId,
  };

  const saved = await persist(next, store);
  if (saved === next) console.log(`  ${paintSuccess(`Eliminada ${picked.name}.`)}`);
  return saved;
}

async function setDefaultCity(store: StoreData): Promise<StoreData> {
  const picked = pickCity(store, "  Número de la ciudad default: ");
  if (!picked) return store;

  const next: StoreData = { ...store, defaultCityId: picked.id };
  const saved = await persist(next, store);
  if (saved === next) console.log(`  ${paintSuccess(`Default: ${cityLabel(picked)}.`)}`);
  return saved;
}

async function toggleUnit(store: StoreData): Promise<StoreData> {
  const unit: TemperatureUnit = store.settings.unit === "celsius" ? "fahrenheit" : "celsius";
  const next: StoreData = { ...store, settings: { unit } };

  const saved = await persist(next, store);
  if (saved === next) {
    const label = unit === "celsius" ? "°C" : "°F";
    console.log(`  ${paintSuccess(`Unidad configurada: ${label}.`)}`);
  }
  return saved;
}
