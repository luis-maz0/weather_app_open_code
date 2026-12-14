export type TemperatureUnit = "celsius" | "fahrenheit";

export type City = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
};

export type Settings = {
  unit: TemperatureUnit;
};

export type StoreData = {
  cities: City[];
  defaultCityId: string | null;
  settings: Settings;
};

export type GeocodingResult = {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
};

export type Weather = {
  temperature: number;
  unitLabel: string;
};

export type DailyForecastDay = {
  date: string;
  max: number;
  min: number;
  weatherCode: number;
};

export type Forecast = {
  days: DailyForecastDay[];
  unitLabel: string;
};
