import type { City } from "./City.ts";
import type { Settings } from "./Settings.ts";

export type StoreData = {
  cities: City[];
  defaultCityId: string | null;
  settings: Settings;
};
