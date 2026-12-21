import { expect, test } from "bun:test";
import {
  paintError,
  paintMenu,
  paintSuccess,
  paintTemperature,
  shouldUseColor,
  stripAnsi,
} from "../../src/utils/colors.ts";

const ENV_KEYS = ["NO_COLOR", "FORCE_COLOR", "TERM"] as const;

function withEnv(
  values: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>>,
  run: () => void,
): void {
  const saved = ENV_KEYS.map((key) => [key, process.env[key]] as const);
  try {
    for (const key of ENV_KEYS) {
      const value = values[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    run();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("NO_COLOR desactiva los colores aunque FORCE_COLOR esté activo", () => {
  withEnv({ NO_COLOR: "1", FORCE_COLOR: "1" }, () => {
    expect(shouldUseColor()).toBe(false);
    expect(paintMenu("menú")).toBe("menú");
  });
});

test("FORCE_COLOR activa el color y aplica el código semántico", () => {
  withEnv({ FORCE_COLOR: "1" }, () => {
    expect(shouldUseColor()).toBe(true);
    expect(paintMenu("menú")).toBe("\u001b[36mmenú\u001b[0m");
    expect(paintTemperature("12.3°C")).toBe("\u001b[33m12.3°C\u001b[0m");
    expect(paintSuccess("ok")).toBe("\u001b[32mok\u001b[0m");
    expect(paintError("error")).toBe("\u001b[31merror\u001b[0m");
  });
});

test("TERM=dumb desactiva los colores", () => {
  withEnv({ TERM: "dumb" }, () => {
    expect(shouldUseColor()).toBe(false);
  });
});

test("stripAnsi quita los códigos y deja el texto original", () => {
  withEnv({ FORCE_COLOR: "1" }, () => {
    const text = "Agregada Ottawa, Canadá.";
    expect(stripAnsi(paintSuccess(text))).toBe(text);
  });
});
