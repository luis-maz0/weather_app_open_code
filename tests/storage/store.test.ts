import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emptyStore, loadStore, normalizeStore, saveStore } from "../../src/storage/store.ts";
import type { City } from "../../src/types/index.ts";

const ottawa: City = {
  id: "ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

async function withTempDir(run: (path: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "weather-cli-"));
  try {
    await run(join(dir, "config.json"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("guarda y carga la configuración", async () => {
  await withTempDir(async (path) => {
    const data = {
      cities: [ottawa],
      defaultCityId: ottawa.id,
      settings: { unit: "fahrenheit" as const },
    };
    await saveStore(data, path);
    expect(await loadStore(path)).toEqual(data);
  });
});

test("archivo inexistente o inválido produce un store vacío", async () => {
  await withTempDir(async (path) => {
    expect(await loadStore(path)).toEqual(emptyStore());
    await Bun.write(path, "no es json");
    expect(await loadStore(path)).toEqual(emptyStore());
  });
});

test("normalizeStore descarta datos inválidos", () => {
  expect(
    normalizeStore({
      cities: [ottawa, { name: "Sin coords" }, null],
      defaultCityId: "inexistente",
      settings: { unit: "kelvin" },
    }),
  ).toEqual({ cities: [ottawa], defaultCityId: null, settings: { unit: "celsius" } });
});
