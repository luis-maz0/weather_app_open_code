import { describe, expect, test } from "bun:test";
import { errorMessage } from "../../src/utils/errors.ts";

describe("errorMessage", () => {
  test("devuelve el mensaje de un Error", () => {
    expect(errorMessage(new Error("falló"))).toBe("falló");
    expect(errorMessage(new TypeError("tipo inválido"))).toBe("tipo inválido");
  });

  test("convierte valores no-Error a cadena", () => {
    expect(errorMessage("texto")).toBe("texto");
    expect(errorMessage(42)).toBe("42");
    expect(errorMessage(null)).toBe("null");
    expect(errorMessage(undefined)).toBe("undefined");
    expect(errorMessage({ a: 1 })).toBe("[object Object]");
  });
});
