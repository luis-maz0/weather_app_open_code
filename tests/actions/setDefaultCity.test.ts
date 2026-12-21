import { describe, expect, test } from "bun:test";
import { setDefaultCity } from "../../src/actions/setDefaultCity.ts";
import { emptyStore, loadStore } from "../../src/storage/store.ts";
import type { City, StoreData } from "../../src/types/index.ts";
import { captureLogs, mockPrompt, withTempHome } from "../helpers/env.ts";

const ottawa: City = {
  id: "ottawa:45.4112:-75.6981",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

const toronto: City = {
  id: "toronto:43.7001:-79.4163",
  name: "Toronto",
  latitude: 43.70011,
  longitude: -79.4163,
  country: "Canadá",
};

function twoCities(): StoreData {
  return {
    cities: [ottawa, toronto],
    defaultCityId: ottawa.id,
    settings: { unit: "celsius" },
  };
}

describe("setDefaultCity", () => {
  test("establece como default la ciudad elegida y persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["2"]);
      try {
        const saved = await setDefaultCity(twoCities());

        expect(saved.defaultCityId).toBe(toronto.id);
        expect(saved.cities).toEqual([ottawa, toronto]);
        expect(await loadStore()).toEqual(saved);
        expect(logs.logs.join("\n")).toContain("Default: Toronto, Canadá.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("una selección inválida no modifica el store", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["9"]);
      try {
        const store = twoCities();
        expect(await setDefaultCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("Selección inválida.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("sin ciudades registradas muestra error", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["1"]);
      try {
        const store = emptyStore();
        expect(await setDefaultCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("No hay ciudades registradas.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });
});
