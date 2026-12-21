import { describe, expect, test } from "bun:test";
import { runCli } from "../src/index.ts";
import { emptyStore, loadStore } from "../src/storage/store.ts";
import { captureLogs, mockFetch, mockPrompt, withTempHome } from "./helpers/env.ts";

describe("runCli", () => {
  test("muestra error ante una opción inválida y sale con la opción 9", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["x", "9"]);
      const restoreFetch = mockFetch(() => {
        throw new Error("no debería llamarse a fetch");
      });
      try {
        await runCli();

        const output = logs.logs.join("\n");
        expect(output).toContain("WEATHER CLI");
        expect(output).toContain("Opción inválida. Intenta de nuevo.");
        expect(output).toContain("¡Hasta luego!");
        expect(output).toContain("Ajustes (°C)");
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("la opción 8 cambia la unidad, persiste y el menú siguiente la refleja", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["8", "9"]);
      try {
        await runCli();

        expect(await loadStore()).toEqual({
          ...emptyStore(),
          settings: { unit: "fahrenheit" },
        });
        const output = logs.logs.join("\n");
        expect(output).toContain("Unidad configurada: °F.");
        expect(output).toContain("Ajustes (°F)");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("la opción 1 sin ciudad default muestra el error correspondiente", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["1", "9"]);
      const restoreFetch = mockFetch(() => {
        throw new Error("no debería llamarse a fetch");
      });
      try {
        await runCli();
        expect(logs.logs.join("\n")).toContain(
          "No hay ciudad default. Agrega una con la opción 3.",
        );
      } finally {
        restoreFetch();
        restorePrompt();
        logs.restore();
      }
    });
  });

  test("la opción 3 agrega una ciudad, la deja como default y la persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt(["3", "Ottawa", "9"]);
      const restoreFetch = mockFetch(() =>
        Response.json({
          results: [
            {
              name: "Ottawa",
              latitude: 45.41117,
              longitude: -75.69812,
              country: "Canadá",
            },
          ],
        }),
      );
      try {
        await runCli();

        const saved = await loadStore();
        expect(saved.cities).toHaveLength(1);
        const city = saved.cities[0];
        expect(city?.name).toBe("Ottawa");
        expect(saved.defaultCityId).toBe(city?.id ?? null);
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

  test("si se cancela el prompt sale mostrando la despedida", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt([null]);
      try {
        await runCli();
        expect(logs.logs.join("\n")).toContain("¡Hasta luego!");
      } finally {
        restorePrompt();
        logs.restore();
      }
    });
  });
});
