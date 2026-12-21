import { describe, expect, test } from "bun:test";
import type { City } from "../../src/types/index.ts";
import {
  buildForecastDaysUrl,
  buildForecastUrl,
  fetchForecast,
  fetchWeather,
} from "../../src/api/weather.ts";

const ottawa: City = {
  id: "ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

function mockFetch(handler: (url: string) => Response): typeof fetch {
  return (async (input: unknown) => handler(String(input))) as typeof fetch;
}

describe("URLs de la API", () => {
  test("forecast en Celsius", () => {
    expect(buildForecastUrl(ottawa, "celsius")).toBe(
      "https://api.open-meteo.com/v1/forecast?latitude=45.41117&longitude=-75.69812&current=temperature_2m&temperature_unit=celsius",
    );
  });

  test("forecast en Fahrenheit", () => {
    expect(buildForecastUrl(ottawa, "fahrenheit")).toBe(
      "https://api.open-meteo.com/v1/forecast?latitude=45.41117&longitude=-75.69812&current=temperature_2m&temperature_unit=fahrenheit",
    );
  });

  test("pronóstico de 7 días incluye máximas, mínimas y código de clima", () => {
    expect(buildForecastDaysUrl(ottawa, "celsius")).toBe(
      "https://api.open-meteo.com/v1/forecast?latitude=45.41117&longitude=-75.69812&daily=temperature_2m_max%2Ctemperature_2m_min%2Cweather_code&forecast_days=7&timezone=auto&temperature_unit=celsius",
    );
  });

  test("pronóstico de 7 días respeta la unidad configurada", () => {
    expect(buildForecastDaysUrl(ottawa, "fahrenheit")).toContain("temperature_unit=fahrenheit");
  });
});

describe("fetchWeather", () => {
  test("lee temperatura y unidad de la respuesta", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch((url) => {
      expect(url).toBe(buildForecastUrl(ottawa, "fahrenheit"));
      return Response.json({
        current: { temperature_2m: 59.4 },
        current_units: { temperature_2m: "°F" },
      });
    });

    try {
      expect(await fetchWeather(ottawa, "fahrenheit")).toEqual({
        temperature: 59.4,
        unitLabel: "°F",
      });
    } finally {
      globalThis.fetch = original;
    }
  });

  test("usa la unidad local si la API no la devuelve", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch(() => Response.json({ current: { temperature_2m: 12.34 } }));
    try {
      expect(await fetchWeather(ottawa, "celsius")).toEqual({
        temperature: 12.34,
        unitLabel: "°C",
      });
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("fetchForecast", () => {
  const dailyResponse = {
    daily: {
      time: [
        "2026-12-14",
        "2026-12-15",
        "2026-12-16",
        "2026-12-17",
        "2026-12-18",
        "2026-12-19",
        "2026-12-20",
      ],
      temperature_2m_max: [2.1, 3.2, 4.3, 5.4, 6.5, 7.6, 8.7],
      temperature_2m_min: [-4.1, -3.2, -2.3, -1.4, -0.5, 0.6, 1.7],
      weather_code: [0, 1, 2, 3, 45, 61, 95],
    },
    daily_units: { temperature_2m_max: "°C", temperature_2m_min: "°C" },
  };

  test("lee los 7 días con máxima, mínima y condición", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch((url) => {
      expect(url).toBe(buildForecastDaysUrl(ottawa, "celsius"));
      return Response.json(dailyResponse);
    });

    try {
      const forecast = await fetchForecast(ottawa, "celsius");
      expect(forecast.unitLabel).toBe("°C");
      expect(forecast.days).toHaveLength(7);
      expect(forecast.days[0]).toEqual({
        date: "2026-12-14",
        max: 2.1,
        min: -4.1,
        weatherCode: 0,
      });
      expect(forecast.days[6]?.weatherCode).toBe(95);
    } finally {
      globalThis.fetch = original;
    }
  });

  test("usa la unidad local si la API no la devuelve", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch(() => Response.json({ daily: dailyResponse.daily }));
    try {
      expect((await fetchForecast(ottawa, "fahrenheit")).unitLabel).toBe("°F");
    } finally {
      globalThis.fetch = original;
    }
  });

  test("lanza error en HTTP no OK", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch(() => new Response("error", { status: 500 }));
    try {
      await expect(fetchForecast(ottawa, "celsius")).rejects.toThrow("HTTP 500");
    } finally {
      globalThis.fetch = original;
    }
  });

  test("rechaza arrays desalineados", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch(() =>
      Response.json({
        daily: { ...dailyResponse.daily, temperature_2m_min: [1, 2, 3] },
      }),
    );
    try {
      await expect(fetchForecast(ottawa, "celsius")).rejects.toThrow(
        "Respuesta de pronóstico inválida",
      );
    } finally {
      globalThis.fetch = original;
    }
  });
});
