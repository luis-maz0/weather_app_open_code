import { expect, test } from "bun:test";
import {
  addCityToStore,
  createCityId,
  removeCityFromStore,
  setDefaultCityInStore,
} from "../../src/storage/citiesStorage.ts";
import { emptyStore } from "../../src/storage/store.ts";
import type { City } from "../../src/types/index.ts";

const ottawa: City = {
  id: "ottawa:45.4112:-75.6981",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

const lima: City = {
  id: "lima:-12.0464:-77.0428",
  name: "Lima",
  latitude: -12.04637,
  longitude: -77.04279,
  country: "Perú",
};

test("createCityId normaliza nombre y coordenadas", () => {
  expect(createCityId("Ottawa", 45.41117, -75.69812)).toBe("ottawa:45.4112:-75.6981");
});

test("addCityToStore agrega y marca default la primera ciudad", () => {
  const next = addCityToStore(emptyStore(), ottawa);
  expect(next.cities).toEqual([ottawa]);
  expect(next.defaultCityId).toBe(ottawa.id);
});

test("addCityToStore no reemplaza el default existente", () => {
  const base = addCityToStore(emptyStore(), ottawa);
  const next = addCityToStore(base, lima);
  expect(next.defaultCityId).toBe(ottawa.id);
  expect(next.cities).toHaveLength(2);
});

test("removeCityFromStore reasigna default al eliminar la ciudad default", () => {
  const base = addCityToStore(addCityToStore(emptyStore(), ottawa), lima);
  const next = removeCityFromStore(base, ottawa.id);
  expect(next.cities).toEqual([lima]);
  expect(next.defaultCityId).toBe(lima.id);
});

test("setDefaultCityInStore actualiza el default", () => {
  const base = addCityToStore(addCityToStore(emptyStore(), ottawa), lima);
  expect(setDefaultCityInStore(base, lima.id).defaultCityId).toBe(lima.id);
});
