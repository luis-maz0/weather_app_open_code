import { describe, expect, test } from "bun:test";
import { persist } from "../../src/actions/persist.ts";
import { emptyStore, loadStore } from "../../src/storage/store.ts";
import { captureLogs, withTempHome } from "../helpers/env.ts";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

describe("persist", () => {
  test("guarda el store y devuelve el nuevo estado", async () => {
    await withTempHome(async () => {
      const logs = captureLogs();
      try {
        const current = emptyStore();
        const next = { ...current, settings: { unit: "fahrenheit" as const } };

        const saved = await persist(next, current);

        expect(saved).toBe(next);
        expect(await loadStore()).toEqual(next);
        expect(logs.logs).toHaveLength(0);
      } finally {
        logs.restore();
      }
    });
  });

  test("si falla el guardado conserva el store actual y muestra el error", async () => {
    await withTempHome(async (home) => {
      const logs = captureLogs();
      try {
        // Un archivo donde debería ir el directorio hace fallar el mkdir.
        await writeFile(join(home, ".weather-cli"), "bloqueo");

        const current = emptyStore();
        const next = { ...current, settings: { unit: "fahrenheit" as const } };

        const saved = await persist(next, current);

        expect(saved).toBe(current);
        expect(logs.logs.join("\n")).toContain("No se pudo guardar la configuración:");
      } finally {
        logs.restore();
      }
    });
  });
});
