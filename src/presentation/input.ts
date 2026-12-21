import type { City, StoreData } from "../types/index.ts";
import { printCityList, printError } from "./output.ts";

export function askCityName(): string {
  const answer = prompt("  Nombre de la ciudad: ");
  return (answer ?? "").trim();
}

export function pickCity(store: StoreData, question: string): City | null {
  if (store.cities.length === 0) {
    printError("No hay ciudades registradas.");
    return null;
  }

  printCityList(store.cities);

  const answer = prompt(question);
  const index = Number((answer ?? "").trim()) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= store.cities.length) {
    printError("Selección inválida.");
    return null;
  }
  return store.cities[index] ?? null;
}
