import { describe, expect, test } from "bun:test";
import {
  printCityList,
  printError,
  printForecast,
  printGoodbye,
  printSuccess,
  printWeather,
} from "../../src/presentation/output.ts";
import type { City, Forecast } from "../../src/types/index.ts";
import { stripAnsi } from "../../src/utils/colors.ts";
import { captureLogs } from "../helpers/env.ts";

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

const forecast: Forecast = {
  unitLabel: "°C",
  days: [
    { date: "2026-12-14", max: 2.1, min: -4.1, weatherCode: 0 },
    { date: "2026-12-15", max: 3.2, min: -3.2, weatherCode: 61 },
  ],
};

function plain(logs: string[]): string[] {
  return logs.map(stripAnsi);
}

describe("salida por consola", () => {
  test("printError y printSuccess agregan sangría", () => {
    const logs = captureLogs();
    try {
      printError("falló");
      printSuccess("listo");
      expect(plain(logs.logs)).toEqual(["  falló", "  listo"]);
    } finally {
      logs.restore();
    }
  });

  test("printGoodbye muestra la despedida", () => {
    const logs = captureLogs();
    try {
      printGoodbye();
      expect(plain(logs.logs)).toEqual(["\n¡Hasta luego!"]);
    } finally {
      logs.restore();
    }
  });

  test("printWeather formatea lugar y temperatura", () => {
    const logs = captureLogs();
    try {
      printWeather(ottawa, { temperature: 12.34, unitLabel: "°C" });
      expect(plain(logs.logs)).toEqual(["  Ottawa, Canadá: 12.3°C"]);
    } finally {
      logs.restore();
    }
  });

  test("printForecast imprime una línea por día con máxima, mínima y condición", () => {
    const logs = captureLogs();
    try {
      printForecast(ottawa, forecast);
      const lines = plain(logs.logs);
      expect(lines).toHaveLength(3);
      expect(lines[0]).toBe("  Ottawa, Canadá");
      expect(lines[1]).toMatch(/^ {4}.+: 2\.1°C \/ -4\.1°C — Despejado$/);
      expect(lines[2]).toMatch(/^ {4}.+: 3\.2°C \/ -3\.2°C — Lluvia ligera$/);
    } finally {
      logs.restore();
    }
  });

  test("printCityList enumera las ciudades desde 1", () => {
    const logs = captureLogs();
    try {
      printCityList([ottawa, toronto]);
      expect(plain(logs.logs)).toEqual([
        "  Ciudades:",
        "    1. Ottawa, Canadá",
        "    2. Toronto, Canadá",
      ]);
    } finally {
      logs.restore();
    }
  });

  test("captura los logs sin códigos ANSI aunque el color esté activo", () => {
    const previousForceColor = process.env.FORCE_COLOR;
    const previousNoColor = process.env.NO_COLOR;
    process.env.FORCE_COLOR = "1";
    delete process.env.NO_COLOR;

    const logs = captureLogs();
    try {
      printWeather(ottawa, { temperature: 12.34, unitLabel: "°C" });
      expect(logs.logs).toEqual(["  Ottawa, Canadá: 12.3°C"]);
      expect(logs.logs.join("\n")).not.toMatch(/\u001b\[/);
    } finally {
      logs.restore();
      if (previousForceColor === undefined) delete process.env.FORCE_COLOR;
      else process.env.FORCE_COLOR = previousForceColor;
      if (previousNoColor === undefined) delete process.env.NO_COLOR;
      else process.env.NO_COLOR = previousNoColor;
    }
  });
});
