import { describe, expect, test } from "bun:test";
import { showDefaultCityWeather } from "../../src/actions/getWeather.ts";
import { emptyStore } from "../../src/storage/store.ts";
import type { City, StoreData } from "../../src/types/index.ts";
import { captureLogs, mockFetch, withTempHome } from "../helpers/env.ts";

const ottawa: City = {
  id: "ottawa:45.4112:-75.6981",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

function storeWithDefault(unit: "celsius" | "fahrenheit"): StoreData {
  return {
    cities: [ottawa],
    defaultCityId: ottawa.id,
    settings: { unit },
  };
}

describe("showDefaultCityWeather", () => {
  test("sin ciudad default muestra error y no consulta la API", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch(() => {
      throw new Error("no debería llamarse a fetch");
    });
    try {
      await showDefaultCityWeather(emptyStore());
      expect(logs.logs.join("\n")).toContain(
        "No hay ciudad default. Agrega una con la opción 3.",
      );
    } finally {
      restoreFetch();
      logs.restore();
    }
  });

  test("muestra el clima de la ciudad default con la unidad configurada", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch((url) => {
      expect(url).toContain("latitude=45.41117");
      expect(url).toContain("temperature_unit=fahrenheit");
      return Response.json({
        current: { temperature_2m: 59.4 },
        current_units: { temperature_2m: "°F" },
      });
    });
    try {
      await showDefaultCityWeather(storeWithDefault("fahrenheit"));
      expect(logs.logs.join("\n")).toContain("Ottawa, Canadá: 59.4°F");
    } finally {
      restoreFetch();
      logs.restore();
    }
  });

  test("un error de la API muestra el mensaje en español", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch(() => new Response("error", { status: 500 }));
    try {
      await showDefaultCityWeather(storeWithDefault("celsius"));
      expect(logs.logs.join("\n")).toContain(
        "No se pudo obtener el clima de Ottawa: El clima no está disponible (HTTP 500)",
      );
    } finally {
      restoreFetch();
      logs.restore();
    }
  });
});
