import { addCity } from "./actions/addCity.ts";
import { showDefaultForecast, showForecastForPickedCity } from "./actions/getForecast.ts";
import { showDefaultCityWeather } from "./actions/getWeather.ts";
import { showAllCitiesWeather } from "./actions/listCities.ts";
import { removeCity } from "./actions/removeCity.ts";
import { setDefaultCity } from "./actions/setDefaultCity.ts";
import { toggleUnit } from "./actions/toggleUnit.ts";
import { printMenu, promptMenuSelection } from "./presentation/menu.ts";
import { printError, printGoodbye } from "./presentation/output.ts";
import { loadStore } from "./storage/store.ts";

export async function runCli(): Promise<void> {
  let store = await loadStore();

  while (true) {
    printMenu(store);

    const answer = promptMenuSelection();
    if (answer === null) {
      printGoodbye();
      return;
    }

    switch (answer.trim()) {
      case "1":
        await showDefaultCityWeather(store);
        break;
      case "2":
        await showAllCitiesWeather(store);
        break;
      case "3":
        store = await addCity(store);
        break;
      case "4":
        store = await removeCity(store);
        break;
      case "5":
        store = await setDefaultCity(store);
        break;
      case "6":
        await showDefaultForecast(store);
        break;
      case "7":
        await showForecastForPickedCity(store);
        break;
      case "8":
        store = await toggleUnit(store);
        break;
      case "9":
        printGoodbye();
        return;
      default:
        printError("Opción inválida. Intenta de nuevo.");
    }
  }
}
