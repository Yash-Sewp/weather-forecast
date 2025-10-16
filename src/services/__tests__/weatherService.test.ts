import { weatherService } from '../weatherService';
import { City, WeatherResponse } from '../../types';

describe('WeatherService', () => {
  const mockCity: City = {
    id: 12345,
    name: 'Test City',
    country: 'Test Country',
    countryCode: 'TC',
    latitude: 40.7128,
    longitude: -74.0060,
  };

  const mockWeatherResponse: WeatherResponse = {
    latitude: 40.7128,
    longitude: -74.0060,
    timezone: 'America/New_York',
    current: {
      time: '2025-01-15T12:00',
      temperature_2m: 20.5,
      relative_humidity_2m: 65,
      precipitation: 0,
      weather_code: 0,
      wind_speed_10m: 12.5,
    },
    daily: {
      time: ['2025-01-15', '2025-01-16', '2025-01-17'],
      weather_code: [0, 2, 61],
      temperature_2m_max: [22, 20, 18],
      temperature_2m_min: [15, 14, 12],
      sunrise: ['2025-01-15T07:15', '2025-01-16T07:16', '2025-01-17T07:17'],
      sunset: ['2025-01-15T17:00', '2025-01-16T17:01', '2025-01-17T17:02'],
      precipitation_sum: [0, 2, 10],
      precipitation_probability_max: [0, 20, 80],
      wind_speed_10m_max: [15, 18, 25],
    },
  };

  describe('transformWeatherResponse', () => {
    it('should transform API response to internal Weather type', () => {
      const weather = weatherService.transformWeatherResponse(mockCity, mockWeatherResponse);

      expect(weather.city).toEqual(mockCity);
      expect(weather.timezone).toBe('America/New_York');
      expect(weather.current).toBeDefined();
      expect(weather.daily).toBeDefined();
    });

    it('should transform current weather correctly', () => {
      const weather = weatherService.transformWeatherResponse(mockCity, mockWeatherResponse);

      expect(weather.current.temperature).toBe(20.5);
      expect(weather.current.humidity).toBe(65);
      expect(weather.current.precipitation).toBe(0);
      expect(weather.current.weatherCode).toBe(0);
      expect(weather.current.windSpeed).toBe(12.5);
      expect(weather.current.timestamp).toBe('2025-01-15T12:00');
      expect(weather.current.weatherDescription).toBe('Clear sky');
    });

    it('should transform daily forecasts correctly', () => {
      const weather = weatherService.transformWeatherResponse(mockCity, mockWeatherResponse);

      expect(weather.daily).toHaveLength(3);
      
      const firstDay = weather.daily[0];
      expect(firstDay.date).toBe('2025-01-15');
      expect(firstDay.temperatureMax).toBe(22);
      expect(firstDay.temperatureMin).toBe(15);
      expect(firstDay.weatherCode).toBe(0);
      expect(firstDay.weatherDescription).toBe('Clear sky');
      expect(firstDay.precipitationSum).toBe(0);
      expect(firstDay.precipitationProbability).toBe(0);
      expect(firstDay.windSpeedMax).toBe(15);
      expect(firstDay.sunrise).toBe('2025-01-15T07:15');
      expect(firstDay.sunset).toBe('2025-01-15T17:00');
    });

    it('should throw error if current weather is missing', () => {
      const invalidResponse = { ...mockWeatherResponse, current: undefined };

      expect(() => {
        weatherService.transformWeatherResponse(mockCity, invalidResponse);
      }).toThrow('Current weather data is missing from API response');
    });

    it('should throw error if daily weather is missing', () => {
      const invalidResponse = { ...mockWeatherResponse, daily: undefined };

      expect(() => {
        weatherService.transformWeatherResponse(mockCity, invalidResponse);
      }).toThrow('Daily weather data is missing from API response');
    });
  });

  describe('getWeatherDescription', () => {
    it('should return correct descriptions for known weather codes', () => {
      expect(weatherService.getWeatherDescription(0)).toBe('Clear sky');
      expect(weatherService.getWeatherDescription(1)).toBe('Mainly clear');
      expect(weatherService.getWeatherDescription(61)).toBe('Slight rain');
      expect(weatherService.getWeatherDescription(71)).toBe('Slight snow fall');
      expect(weatherService.getWeatherDescription(95)).toBe('Thunderstorm');
    });

    it('should return unknown message for invalid weather codes', () => {
      expect(weatherService.getWeatherDescription(999)).toBe('Unknown weather (code: 999)');
    });
  });

  describe('getForecastByDate', () => {
    it('should find forecast for a valid date', () => {
      const weather = weatherService.transformWeatherResponse(mockCity, mockWeatherResponse);
      const forecast = weatherService.getForecastByDate(weather, '2025-01-16');

      expect(forecast).toBeDefined();
      expect(forecast?.date).toBe('2025-01-16');
      expect(forecast?.temperatureMax).toBe(20);
    });

    it('should return null for a date not in forecast', () => {
      const weather = weatherService.transformWeatherResponse(mockCity, mockWeatherResponse);
      const forecast = weatherService.getForecastByDate(weather, '2025-01-20');

      expect(forecast).toBeNull();
    });
  });
});

