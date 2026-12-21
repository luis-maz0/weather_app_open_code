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
