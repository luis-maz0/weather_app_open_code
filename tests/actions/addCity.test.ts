import { describe, expect, test } from "bun:test";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { addCity } from "../../src/actions/addCity.ts";
import { emptyStore, loadStore } from "../../src/storage/store.ts";
import type { City, StoreData } from "../../src/types/index.ts";
import { captureLogs, mockFetch, mockPrompt, withTempHome } from "../helpers/env.ts";

const ottawaResult = {
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

const ottawa: City = {
  id: "ottawa:45.4112:-75.6981",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

function storeWithOttawa(): StoreData {
  return {
    cities: [ottawa],
    defaultCityId: ottawa.id,
    settings: { unit: "celsius" },
  };
}

describe("addCity", () => {
  test("sin nombre no consulta la API ni persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["   "]);
      const restoreFetch = mockFetch(() => {
        throw new Error("no debería llamarse a fetch");
      });
      try {
        const store = emptyStore();
        expect(await addCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("No ingresaste ningún nombre.");
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("ciudad no encontrada muestra error y no modifica el store", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["Atlantis"]);
      const restoreFetch = mockFetch(() => Response.json({ results: [] }));
      try {
        const store = emptyStore();
        expect(await addCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain('No se encontró "Atlantis".');
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("la primera ciudad agregada se vuelve default y se persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["Ottawa"]);
      const restoreFetch = mockFetch((url) => {
        expect(url).toContain("name=Ottawa");
        expect(url).toContain("language=es");
        return Response.json({ results: [ottawaResult] });
      });
      try {
        const saved = await addCity(emptyStore());

        expect(saved.cities).toEqual([ottawa]);
        expect(saved.defaultCityId).toBe(ottawa.id);
        expect(await loadStore()).toEqual(saved);
        expect(logs.logs.join("\n")).toContain(
          "Agregada Ottawa, Canadá. Es la ciudad default.",
        );
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("una ciudad duplicada no se agrega ni se persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["Ottawa"]);
      const restoreFetch = mockFetch(() => Response.json({ results: [ottawaResult] }));
      try {
        const store = storeWithOttawa();
        const result = await addCity(store);

        expect(result).toBe(store);
        expect(logs.logs.join("\n")).toContain("Ottawa, Canadá ya está registrada.");
        expect(await loadStore()).toEqual(emptyStore());
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("un error de red muestra el mensaje y conserva el store", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["Ottawa"]);
      const restoreFetch = mockFetch(() => {
        throw new Error("sin conexión");
      });
      try {
        const store = emptyStore();
        expect(await addCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain(
          "Error al buscar la ciudad: sin conexión",
        );
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("si falla el guardado conserva el store original", async () => {
    await withTempHome(async (home) => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["Ottawa"]);
      const restoreFetch = mockFetch(() => Response.json({ results: [ottawaResult] }));
      try {
        await writeFile(join(home, ".weather-cli"), "bloqueo");

        const store = emptyStore();
        expect(await addCity(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("No se pudo guardar la configuración:");
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });
});
