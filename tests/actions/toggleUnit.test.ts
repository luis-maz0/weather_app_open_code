import { describe, expect, test } from "bun:test";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { toggleUnit } from "../../src/actions/toggleUnit.ts";
import { emptyStore, loadStore } from "../../src/storage/store.ts";
import { captureLogs, withTempHome } from "../helpers/env.ts";

describe("toggleUnit", () => {
  test("cambia de Celsius a Fahrenheit y persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      try {
        const saved = await toggleUnit(emptyStore());

        expect(saved.settings.unit).toBe("fahrenheit");
        expect(await loadStore()).toEqual(saved);
        expect(logs.logs.join("\n")).toContain("Unidad configurada: °F.");
      } finally {
        logs.restore();
      }
    });
  });

  test("cambia de Fahrenheit a Celsius y persiste", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      try {
        const store = { ...emptyStore(), settings: { unit: "fahrenheit" as const } };
        const saved = await toggleUnit(store);

        expect(saved.settings.unit).toBe("celsius");
        expect(await loadStore()).toEqual(saved);
        expect(logs.logs.join("\n")).toContain("Unidad configurada: °C.");
      } finally {
        logs.restore();
      }
    });
  });

  test("si falla el guardado conserva la unidad anterior", async () => {
    await withTempHome(async (home) => {
      const logs = captureLogs();
      try {
        await writeFile(join(home, ".weather-cli"), "bloqueo");
        const store = emptyStore();

        expect(await toggleUnit(store)).toBe(store);
        expect(logs.logs.join("\n")).toContain("No se pudo guardar la configuración:");
      } finally {
        logs.restore();
      }
    });
  });
});
