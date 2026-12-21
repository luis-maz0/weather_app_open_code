import { spyOn } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripAnsi } from "../../src/utils/colors.ts";

function restoreEnv(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

/**
 * Ejecuta `run` con el home apuntando a un directorio temporal para que
 * `~/.weather-cli/config.json` no toque la configuración real.
 */
export async function withTempHome(run: (home: string) => Promise<void>): Promise<void> {
  const home = await mkdtemp(join(tmpdir(), "weather-cli-home-"));
  const previousHome = process.env.HOME;
  const previousUserProfile = process.env.USERPROFILE;
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    await run(home);
  } finally {
    restoreEnv("HOME", previousHome);
    restoreEnv("USERPROFILE", previousUserProfile);
    await rm(home, { recursive: true, force: true });
  }
}

export function configPath(home: string): string {
  return join(home, ".weather-cli", "config.json");
}

export function captureLogs(): { logs: string[]; restore: () => void } {
  const logs: string[] = [];
  const spy = spyOn(console, "log").mockImplementation((...args: unknown[]) => {
    logs.push(stripAnsi(args.map(String).join(" ")));
  });
  return { logs, restore: () => spy.mockRestore() };
}

export function mockFetch(handler: (url: string) => Response | Promise<Response>): () => void {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: unknown) => handler(String(input))) as typeof fetch;
  return () => {
    globalThis.fetch = original;
  };
}

export function mockPrompt(answers: Array<string | null>): () => void {
  const original = globalThis.prompt;
  const queue = [...answers];
  globalThis.prompt = (() => queue.shift() ?? null) as typeof globalThis.prompt;
  return () => {
    globalThis.prompt = original;
  };
}
