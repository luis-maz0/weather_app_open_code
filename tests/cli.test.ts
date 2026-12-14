import { expect, test } from "bun:test";
import { renderMenu } from "../src/cli.ts";
import { paintMenu, stripAnsi } from "../src/colors.ts";
import { emptyStore } from "../src/store.ts";
import type { City } from "../src/types.ts";

const ottawa: City = {
  id: "ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

test("renderMenu mantiene el menú en texto plano con el conteo y la unidad", () => {
  const store = {
    ...emptyStore(),
    cities: [ottawa],
    defaultCityId: ottawa.id,
    settings: { unit: "fahrenheit" as const },
  };

  const menu = renderMenu(store);

  expect(menu).toContain("Clima de todas las ciudades (1)");
  expect(menu).toContain("6. Pronóstico 7 días (ciudad default)");
  expect(menu).toContain("7. Pronóstico 7 días (elegir ciudad)");
  expect(menu).toContain("Ajustes (°F)");
  expect(menu).not.toMatch(/\u001b\[/);
  expect(stripAnsi(paintMenu(menu))).toBe(menu);
});
