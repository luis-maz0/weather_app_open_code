import { describe, expect, test } from "bun:test";
import type { City } from "../src/types.ts";
import {
  buildForecastUrl,
  buildGeocodingUrl,
  fetchWeather,
  formatWeather,
  formatWeatherParts,
  geocodeCity,
} from "../src/weather.ts";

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
  test("geocoding usa los parámetros del README", () => {
    expect(buildGeocodingUrl("Ottawa")).toBe(
      "https://geocoding-api.open-meteo.com/v1/search?name=Ottawa&count=1&language=es&format=json",
    );
  });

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
});

describe("geocodeCity", () => {
  test("toma el primer resultado", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch((url) => {
      expect(url).toBe(buildGeocodingUrl("Ottawa"));
      return Response.json({
        results: [
          {
            name: "Ottawa",
            latitude: 45.41117,
            longitude: -75.69812,
            country: "Canadá",
            admin1: "Ontario",
          },
        ],
      });
    });

    try {
      expect(await geocodeCity("Ottawa")).toEqual({
        name: "Ottawa",
        latitude: 45.41117,
        longitude: -75.69812,
        country: "Canadá",
        admin1: "Ontario",
      });
    } finally {
      globalThis.fetch = original;
    }
  });

  test("devuelve null si no hay resultados", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch(() => Response.json({ results: [] }));
    try {
      expect(await geocodeCity("NoExiste")).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });

  test("lanza error en HTTP no OK", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mockFetch(() => new Response("error", { status: 500 }));
    try {
      await expect(geocodeCity("Ottawa")).rejects.toThrow("HTTP 500");
    } finally {
      globalThis.fetch = original;
    }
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

test("formatWeatherParts separa lugar, temperatura y unidad", () => {
  expect(formatWeatherParts(ottawa, { temperature: 12.34, unitLabel: "°C" })).toEqual({
    place: "Ottawa, Canadá",
    temperature: "12.3",
    unitLabel: "°C",
  });
});

test("formatWeather muestra nombre, país y temperatura", () => {
  expect(formatWeather(ottawa, { temperature: 12.34, unitLabel: "°C" })).toBe(
    "Ottawa, Canadá: 12.3°C",
  );
});
