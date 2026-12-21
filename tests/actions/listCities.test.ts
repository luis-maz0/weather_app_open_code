import { describe, expect, test } from "bun:test";
import { showAllCitiesWeather } from "../../src/actions/listCities.ts";
import { emptyStore } from "../../src/storage/store.ts";
import type { City, StoreData } from "../../src/types/index.ts";
import { captureLogs, mockFetch } from "../helpers/env.ts";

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

describe("showAllCitiesWeather", () => {
  test("sin ciudades registradas muestra error y no consulta la API", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch(() => {
      throw new Error("no debería llamarse a fetch");
    });
    try {
      await showAllCitiesWeather(emptyStore());
      expect(logs.logs.join("\n")).toContain(
        "No hay ciudades registradas. Agrega una con la opción 3.",
      );
    } finally {
      restoreFetch();
      logs.restore();
    }
  });

  test("muestra el clima de cada ciudad en orden", async () => {
    const logs = captureLogs();
    const urls: string[] = [];
    const restoreFetch = mockFetch((url) => {
      urls.push(url);
      const temperature = url.includes("latitude=45.41117") ? 10.5 : 20.25;
      return Response.json({
        current: { temperature_2m: temperature },
        current_units: { temperature_2m: "°C" },
      });
    });
    try {
      const store: StoreData = {
        cities: [ottawa, toronto],
        defaultCityId: ottawa.id,
        settings: { unit: "celsius" },
      };
      await showAllCitiesWeather(store);

      expect(urls).toHaveLength(2);
      expect(urls[0]).toContain("latitude=45.41117");
      expect(urls[1]).toContain("latitude=43.70011");
      expect(logs.logs.join("\n")).toContain("Ottawa, Canadá: 10.5°C");
      expect(logs.logs.join("\n")).toContain("Toronto, Canadá: 20.3°C");
    } finally {
      restoreFetch();
      logs.restore();
    }
  });

  test("sigue con las demás ciudades si una falla", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch((url) => {
      if (url.includes("latitude=45.41117")) {
        return new Response("error", { status: 503 });
      }
      return Response.json({ current: { temperature_2m: 20.25 } });
    });
    try {
      const store: StoreData = {
        cities: [ottawa, toronto],
        defaultCityId: ottawa.id,
        settings: { unit: "celsius" },
      };
      await showAllCitiesWeather(store);

      expect(logs.logs.join("\n")).toContain(
        "No se pudo obtener el clima de Ottawa: El clima no está disponible (HTTP 503)",
      );
      expect(logs.logs.join("\n")).toContain("Toronto, Canadá: 20.3°C");
    } finally {
      restoreFetch();
      logs.restore();
    }
  });
});
