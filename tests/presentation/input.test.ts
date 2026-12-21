import { describe, expect, test } from "bun:test";
import { askCityName, pickCity } from "../../src/presentation/input.ts";
import type { City, StoreData } from "../../src/types/index.ts";
import { captureLogs, mockPrompt } from "../helpers/env.ts";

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

function storeWithTwoCities(): StoreData {
  return {
    cities: [ottawa, toronto],
    defaultCityId: ottawa.id,
    settings: { unit: "celsius" },
  };
}

describe("askCityName", () => {
  test("recorta espacios del nombre ingresado", () => {
    const restorePrompt = mockPrompt(["  Ottawa  "]);
    try {
      expect(askCityName()).toBe("Ottawa");
    } finally {
      restorePrompt();
    }
  });

  test("devuelve cadena vacía si se cancela el prompt", () => {
    const restorePrompt = mockPrompt([null]);
    try {
      expect(askCityName()).toBe("");
    } finally {
      restorePrompt();
    }
  });
});

describe("pickCity", () => {
  test("sin ciudades registradas muestra error y devuelve null", () => {
    const logs = captureLogs();
    const restorePrompt = mockPrompt(["1"]);
    try {
      const result = pickCity(
        { cities: [], defaultCityId: null, settings: { unit: "celsius" } },
        "  Elige: ",
      );
      expect(result).toBeNull();
      expect(logs.logs.join("\n")).toContain("No hay ciudades registradas.");
    } finally {
      restorePrompt();
      logs.restore();
    }
  });

  test("devuelve la ciudad correspondiente al número elegido", () => {
    const logs = captureLogs();
    const restorePrompt = mockPrompt([" 2 "]);
    try {
      const result = pickCity(storeWithTwoCities(), "  Elige: ");
      expect(result).toEqual(toronto);
      expect(logs.logs.join("\n")).toContain("1. Ottawa, Canadá");
      expect(logs.logs.join("\n")).toContain("2. Toronto, Canadá");
    } finally {
      restorePrompt();
      logs.restore();
    }
  });

  test.each(["abc", "0", "3", "", null])(
    "una selección inválida (%p) devuelve null y muestra error",
    (answer) => {
      const logs = captureLogs();
      const restorePrompt = mockPrompt([answer]);
      try {
        const result = pickCity(storeWithTwoCities(), "  Elige: ");
        expect(result).toBeNull();
        expect(logs.logs.join("\n")).toContain("Selección inválida.");
      } finally {
        restorePrompt();
        logs.restore();
      }
    },
  );
});
