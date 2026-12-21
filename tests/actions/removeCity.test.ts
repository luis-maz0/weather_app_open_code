import { describe, expect, test } from "bun:test";
import { removeCity } from "../../src/actions/removeCity.ts";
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

describe("removeCity", () => {
  test("elimina la ciudad elegida y reasigna el default si era la default", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["1"]);
      try {
        const store = twoCities();
        const saved = await removeCity(store);

        expect(saved.cities).toEqual([toronto]);
        expect(saved.defaultCityId).toBe(toronto.id);
        expect(await loadStore()).toEqual(saved);
        expect(logs.logs.join("\n")).toContain("Eliminada Ottawa.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("eliminar una ciudad no default mantiene el default actual", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["2"]);
      try {
        const saved = await removeCity(twoCities());

        expect(saved.cities).toEqual([ottawa]);
        expect(saved.defaultCityId).toBe(ottawa.id);
        expect(logs.logs.join("\n")).toContain("Eliminada Toronto.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("una selección inválida no modifica el store", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["abc"]);
      try {
        const store = twoCities();
        expect(await removeCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("Selección inválida.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("sin ciudades registradas muestra error y no persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["1"]);
      try {
        const store = emptyStore();
        expect(await removeCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("No hay ciudades registradas.");
        expect(await loadStore()).toEqual(emptyStore());
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });
});
