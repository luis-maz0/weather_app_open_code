import { describe, expect, test } from "bun:test";
import type { City } from "../../src/types/index.ts";
import {
  describeWeatherCode,
  formatCityLabel,
  formatForecast,
  formatForecastParts,
  formatWeather,
  formatWeatherParts,
} from "../../src/utils/format.ts";

const ottawa: City = {
  id: "ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

describe("describeWeatherCode", () => {
  test("traduce códigos WMO conocidos", () => {
    expect(describeWeatherCode(0)).toBe("Despejado");
    expect(describeWeatherCode(2)).toBe("Parcialmente nublado");
    expect(describeWeatherCode(61)).toBe("Lluvia ligera");
    expect(describeWeatherCode(95)).toBe("Tormenta eléctrica");
  });

  test("tiene un valor por defecto", () => {
    expect(describeWeatherCode(999)).toBe("Condición desconocida");
  });
});

describe("formatForecast", () => {
  const forecast = {
    unitLabel: "°C",
    days: [{ date: "2026-12-14", max: 12.34, min: 4.56, weatherCode: 2 }],
  };

  test("formatForecastParts separa lugar, fechas y temperatura", () => {
    const parts = formatForecastParts(ottawa, forecast);
    expect(parts.place).toBe("Ottawa, Canadá");
    expect(parts.unitLabel).toBe("°C");
    expect(parts.days[0]).toEqual({
      label: expect.stringContaining("14 dic") as string,
      max: "12.3",
      min: "4.6",
      condition: "Parcialmente nublado",
    });
  });

  test("muestra una línea por día con máxima, mínima y condición", () => {
    const text = formatForecast(ottawa, forecast);
    expect(text).toContain("Ottawa, Canadá");
    expect(text).toContain("12.3°C / 4.6°C — Parcialmente nublado");
  });
});

test("formatCityLabel une nombre, admin1 y país", () => {
  expect(formatCityLabel({ ...ottawa, admin1: "Ontario" })).toBe("Ottawa, Ontario, Canadá");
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
