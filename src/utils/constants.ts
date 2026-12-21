export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
export const DAILY_FIELDS = "temperature_2m_max,temperature_2m_min,weather_code";
export const FORECAST_DAYS = 7;

export const CONFIG_DIR_NAME = ".weather-cli";
export const CONFIG_FILE_NAME = "config.json";

export const UNIT_LABELS = {
  celsius: "°C",
  fahrenheit: "°F",
} as const;
