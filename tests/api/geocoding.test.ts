import { describe, expect, test } from "bun:test";
import { buildGeocodingUrl, geocodeCity } from "../../src/api/geocoding.ts";

function mockFetch(handler: (url: string) => Response): typeof fetch {
  return (async (input: unknown) => handler(String(input))) as typeof fetch;
}

describe("buildGeocodingUrl", () => {
  test("geocoding usa los parámetros del README", () => {
    expect(buildGeocodingUrl("Ottawa")).toBe(
      "https://geocoding-api.open-meteo.com/v1/search?name=Ottawa&count=1&language=es&format=json",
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
