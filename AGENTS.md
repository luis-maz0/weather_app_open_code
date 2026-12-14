# AGENTS.md

## Project shape
- Bun + TypeScript CLI. `index.ts` only calls `runCli()` from `src/cli.ts`; logic is split across `src/cli.ts` (menu/input), `src/weather.ts` (Open-Meteo), `src/store.ts` (persistence), `src/colors.ts` (ANSI styling via `NO_COLOR`/`FORCE_COLOR`), `src/types.ts`, and `src/guards.ts`.
- `README.md` is the spec (Spanish): the CLI renders its menu verbatim with a dynamic city count and °C/°F label, supports default city, multiple cities, add/remove/set-default, and ends as a standalone executable. Keep user-facing copy in Spanish.
- Weather flow: geocoding `/v1/search?name=...&count=1&language=es&format=json`, then forecast `/v1/forecast?...&current=temperature_2m&temperature_unit=<celsius|fahrenheit>`. The 7-day forecast uses the same endpoint with `daily=temperature_2m_max,temperature_2m_min,weather_code`, `forecast_days=7` and `timezone=auto`. No API key or env vars.
- State is `~/.weather-cli/config.json` (created on first mutation); missing/corrupt files fall back to an empty store. City ids are derived from name + coordinates, and the first added city becomes default.

## Commands
- `package.json` scripts: `bun run start`, `bun run typecheck`, `bun test`, `bun run build` (emits `weather` / `weather.exe`, gitignored).
- `tsconfig.json` is strict (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `moduleResolution: bundler`, `noEmit`); relative imports use `.ts` extensions.
- Tests in `tests/` mock `fetch` and need no network; manual CLI smoke tests do need network.
- Dependency manager is Bun (`bun.lock`, TypeScript 7.0.2 via `peerDependencies`): use `bun install`, not npm/yarn.
