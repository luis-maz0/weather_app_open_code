import { expect, test } from "bun:test";
import { emptyStore } from "../../src/storage/store.ts";
import { normalizeSettings, toggleUnitInStore } from "../../src/storage/settingsStorage.ts";

test("normalizeSettings usa celsius por defecto", () => {
  expect(normalizeSettings(undefined)).toEqual({ unit: "celsius" });
  expect(normalizeSettings({ unit: "kelvin" })).toEqual({ unit: "celsius" });
});

test("toggleUnitInStore alterna entre celsius y fahrenheit", () => {
  const celsius = emptyStore();
  const fahrenheit = toggleUnitInStore(celsius);
  expect(fahrenheit.settings.unit).toBe("fahrenheit");
  expect(toggleUnitInStore(fahrenheit).settings.unit).toBe("celsius");
});
