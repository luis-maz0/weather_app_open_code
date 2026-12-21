# AGENTS.md

## Project shape
- Bun + TypeScript CLI. `index.ts` only calls `runCli()` from `src/index.ts`.
- `src/index.ts` runs the menu loop and dispatches actions.
- `src/actions/` contains user-facing flows (`getWeather`, `listCities`, `addCity`, `removeCity`, `setDefaultCity`, `getForecast`, `toggleUnit`) plus `persist`.
- `src/presentation/` handles console I/O: `menu.ts` (render/selection), `output.ts` (colored messages), `input.ts` (prompts).
- `src/api/` integrates Open-Meteo: `geocoding.ts` and `weather.ts` (current + 7-day forecast).
- `src/storage/` manages local state in a single JSON document: `store.ts` (load/save/normalize), `citiesStorage.ts` and `settingsStorage.ts` (pure domain mutations).
- `src/types/` holds shared TypeScript contracts; `src/utils/` holds constants, formatting, colors, guards, and error helpers.
- `README.md` is the spec (Spanish): keep the menu text, option order/count/unit labels, and user-facing copy in Spanish.

## Behavior / data
- Weather flow: geocoding `/v1/search?name=...&count=1&language=es&format=json`, then forecast `/v1/forecast?...&current=temperature_2m&temperature_unit=<celsius|fahrenheit>`. The 7-day forecast uses the same endpoint with `daily=temperature_2m_max,temperature_2m_min,weather_code`, `forecast_days=7` and `timezone=auto`. No API key or env vars.
- State is `~/.weather-cli/config.json` (created on first mutation); missing/corrupt files fall back to an empty store. City ids are derived from name + coordinates, and the first added city becomes default.

## Commands
- `package.json` scripts: `bun run start`, `bun run typecheck`, `bun test`, `bun run build` (executes `typecheck` + all tests first, then emits `weather` / `weather.exe`, gitignored; it does not compile if either fails).
- `tsconfig.json` is strict (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `moduleResolution: bundler`, `noEmit`); relative imports use `.ts` extensions.
- Tests in `tests/` mirror `src/` and mock `fetch`; they need no network. Manual CLI smoke tests do need network.
- Dependency manager is Bun (`bun.lock`): use `bun install`, not npm/yarn.
