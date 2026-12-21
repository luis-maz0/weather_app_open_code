import { describe, expect, test } from "bun:test";
import {
  showDefaultForecast,
  showForecastForPickedCity,
} from "../../src/actions/getForecast.ts";
import { emptyStore } from "../../src/storage/store.ts";
import type { City, StoreData } from "../../src/types/index.ts";
import { captureLogs, mockFetch, mockPrompt, withTempHome } from "../helpers/env.ts";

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

function dailyResponse() {
  return {
    daily: {
      time: ["2026-12-14", "2026-12-15"],
      temperature_2m_max: [2.1, 3.2],
      temperature_2m_min: [-4.1, -3.2],
      weather_code: [0, 61],
    },
    daily_units: { temperature_2m_max: "°C", temperature_2m_min: "°C" },
  };
}

function storeWithTwoCities(): StoreData {
  return {
    cities: [ottawa, toronto],
    defaultCityId: ottawa.id,
    settings: { unit: "celsius" },
  };
}

describe("showDefaultForecast", () => {
  test("sin ciudad default muestra error y no consulta la API", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch(() => {
      throw new Error("no debería llamarse a fetch");
    });
    try {
      await showDefaultForecast(emptyStore());
      expect(logs.logs.join("\n")).toContain(
        "No hay ciudad default. Agrega una con la opción 3.",
      );
    } finally {
      restoreFetch();
      logs.restore();
    }
  });

  test("muestra el pronóstico de 7 días de la ciudad default", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch((url) => {
      expect(url).toContain("latitude=45.41117");
      expect(url).toContain("forecast_days=7");
      expect(url).toContain("timezone=auto");
      expect(url).toContain("temperature_unit=celsius");
      return Response.json(dailyResponse());
    });
    try {
      await showDefaultForecast(storeWithTwoCities());

      const output = logs.logs.join("\n");
      expect(output).toContain("Ottawa, Canadá");
      expect(output).toContain("2.1°C / -4.1°C — Despejado");
      expect(output).toContain("3.2°C / -3.2°C — Lluvia ligera");
    } finally {
      restoreFetch();
      logs.restore();
    }
  });

  test("un error de la API muestra el mensaje en español", async () => {
    const logs = captureLogs();
    const restoreFetch = mockFetch(() => new Response("error", { status: 500 }));
    try {
      await showDefaultForecast(storeWithTwoCities());
      expect(logs.logs.join("\n")).toContain(
        "No se pudo obtener el pronóstico de Ottawa: El pronóstico no está disponible (HTTP 500)",
      );
    } finally {
      restoreFetch();
      logs.restore();
    }
  });
});

describe("showForecastForPickedCity", () => {
  test("muestra el pronóstico de la ciudad elegida", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["2"]);
      const restoreFetch = mockFetch((url) => {
        expect(url).toContain("latitude=43.70011");
        return Response.json(dailyResponse());
      });
      try {
        await showForecastForPickedCity(storeWithTwoCities());

        const output = logs.logs.join("\n");
        expect(output).toContain("Toronto, Canadá");
        expect(output).toContain("2.1°C / -4.1°C — Despejado");
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("una selección inválida no consulta la API", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["99"]);
      const restoreFetch = mockFetch(() => {
        throw new Error("no debería llamarse a fetch");
      });
      try {
        await showForecastForPickedCity(storeWithTwoCities());
        expect(logs.logs.join("\n")).toContain("Selección inválida.");
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("sin ciudades registradas muestra error", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["1"]);
      const restoreFetch = mockFetch(() => {
        throw new Error("no debería llamarse a fetch");
      });
      try {
        await showForecastForPickedCity(emptyStore());
        expect(logs.logs.join("\n")).toContain("No hay ciudades registradas.");
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });
});
