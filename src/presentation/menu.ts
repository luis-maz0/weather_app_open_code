import { paintMenu } from "../utils/colors.ts";
import { UNIT_LABELS } from "../utils/constants.ts";
import type { MenuOption, StoreData } from "../types/index.ts";

export const MENU_OPTIONS: MenuOption[] = [
  { key: "1", label: "Clima de ciudad default" },
  { key: "2", label: "Clima de todas las ciudades" },
  { key: "3", label: "Buscar y agregar ciudad" },
  { key: "4", label: "Eliminar ciudad" },
  { key: "5", label: "Establecer ciudad default" },
  { key: "6", label: "Pronóstico 7 días (ciudad default)" },
  { key: "7", label: "Pronóstico 7 días (elegir ciudad)" },
  { key: "8", label: "Ajustes" },
  { key: "9", label: "Salir" },
];

function menuLabel(option: MenuOption, store: StoreData): string {
  if (option.key === "2") return `${option.label} (${store.cities.length})`;
  if (option.key === "8") return `${option.label} (${UNIT_LABELS[store.settings.unit]})`;
  return option.label;
}

export function renderMenu(store: StoreData): string {
  return [
    "════════════════════════════════════════",
    "         WEATHER CLI",
    "════════════════════════════════════════",
    ...MENU_OPTIONS.map((option) => `  ${option.key}. ${menuLabel(option, store)}`),
    "════════════════════════════════════════",
  ].join("\n");
}

export function printMenu(store: StoreData): void {
  console.log();
  console.log(paintMenu(renderMenu(store)));
}

export function promptMenuSelection(): string | null {
  return prompt("  Selecciona una opción: ");
}
