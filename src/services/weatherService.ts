import {
  Weather,
  CurrentWeather,
  DailyForecast,
  City,
  WeatherResponse,
} from '../types';

/**
 * Maps WMO weather codes to human-readable descriptions
 * https://open-meteo.com/en/docs
 */
const WEATHER_CODE_DESCRIPTIONS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow fall',
  73: 'Moderate snow fall',
  75: 'Heavy snow fall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

/**
 * Service for processing and transforming weather data
 */
export class WeatherService {
  /**
   * Transform OpenMeteo API response to internal Weather type
   */
  transformWeatherResponse(city: City, response: WeatherResponse): Weather {
    const current = this.transformCurrentWeather(response);
    const daily = this.transformDailyForecast(response);

    return {
      city,
      current,
      daily,
      timezone: response.timezone,
    };
  }

  /**
   * Transform current weather data
   */
  private transformCurrentWeather(response: WeatherResponse): CurrentWeather {
    if (!response.current) {
      throw new Error('Current weather data is missing from API response');
    }

    return {
      temperature: response.current.temperature_2m,
      weatherCode: response.current.weather_code,
      weatherDescription: this.getWeatherDescription(response.current.weather_code),
      windSpeed: response.current.wind_speed_10m,
      precipitation: response.current.precipitation,
      humidity: response.current.relative_humidity_2m,
      timestamp: response.current.time,
    };
  }

  /**
   * Transform daily forecast data
   */
  private transformDailyForecast(response: WeatherResponse): DailyForecast[] {
    if (!response.daily) {
      throw new Error('Daily weather data is missing from API response');
    }

    const { daily } = response;
    const forecasts: DailyForecast[] = [];

    for (let i = 0; i < daily.time.length; i++) {
      forecasts.push({
        date: daily.time[i],
        temperatureMax: daily.temperature_2m_max[i],
        temperatureMin: daily.temperature_2m_min[i],
        weatherCode: daily.weather_code[i],
        weatherDescription: this.getWeatherDescription(daily.weather_code[i]),
        precipitationSum: daily.precipitation_sum[i],
        precipitationProbability: daily.precipitation_probability_max[i],
        windSpeedMax: daily.wind_speed_10m_max[i],
        sunrise: daily.sunrise[i],
        sunset: daily.sunset[i],
      });
    }

    return forecasts;
  }

  /**
   * Get human-readable description for weather code
   */
  getWeatherDescription(code: number): string {
    return WEATHER_CODE_DESCRIPTIONS[code] || `Unknown weather (code: ${code})`;
  }

  /**
   * Get forecast for a specific date
   */
  getForecastByDate(weather: Weather, date: string): DailyForecast | null {
    return weather.daily.find((forecast) => forecast.date === date) || null;
  }
}

export const weatherService = new WeatherService();

