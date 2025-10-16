import { GraphQLError } from 'graphql';
import { resolvers } from '../index';
import { openMeteoService } from '../../services/openMeteoService';
import { weatherService } from '../../services/weatherService';
import { activityRankingService } from '../../services/activityRankingService';
import { City, ActivityType, SuitabilityLevel } from '../../types';

// Mock the services
jest.mock('../../services/openMeteoService');
jest.mock('../../services/weatherService');
jest.mock('../../services/activityRankingService');

describe('GraphQL Resolvers', () => {
  const mockCity: City = {
    id: 12345,
    name: 'New York',
    country: 'United States',
    countryCode: 'US',
    latitude: 40.7128,
    longitude: -74.0060,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Query.searchCities', () => {
    it('should return cities for valid query', async () => {
      const mockCities = [mockCity];
      (openMeteoService.searchCities as jest.Mock).mockResolvedValue(mockCities);

      const result = await resolvers.Query.searchCities(null, { query: 'New York' });

      expect(result).toEqual(mockCities);
      expect(openMeteoService.searchCities).toHaveBeenCalledWith('New York', 10);
    });

    it('should respect limit parameter', async () => {
      (openMeteoService.searchCities as jest.Mock).mockResolvedValue([]);

      await resolvers.Query.searchCities(null, { query: 'London', limit: 5 });

      expect(openMeteoService.searchCities).toHaveBeenCalledWith('London', 5);
    });

    it('should throw error for empty query', async () => {
      await expect(
        resolvers.Query.searchCities(null, { query: '' })
      ).rejects.toThrow(GraphQLError);

      await expect(
        resolvers.Query.searchCities(null, { query: '   ' })
      ).rejects.toThrow('Query parameter is required and cannot be empty');
    });

    it('should throw error for invalid limit', async () => {
      await expect(
        resolvers.Query.searchCities(null, { query: 'Paris', limit: 0 })
      ).rejects.toThrow('Limit must be between 1 and 100');

      await expect(
        resolvers.Query.searchCities(null, { query: 'Paris', limit: 101 })
      ).rejects.toThrow('Limit must be between 1 and 100');
    });

    it('should handle service errors gracefully', async () => {
      (openMeteoService.searchCities as jest.Mock).mockRejectedValue(
        new Error('API Error')
      );

      await expect(
        resolvers.Query.searchCities(null, { query: 'Tokyo' })
      ).rejects.toThrow(GraphQLError);
    });
  });

  describe('Query.getWeather', () => {
    const mockWeatherResponse = {
      latitude: 40.7128,
      longitude: -74.0060,
      timezone: 'America/New_York',
      current: {
        time: '2025-01-15T12:00',
        temperature_2m: 20,
        relative_humidity_2m: 65,
        precipitation: 0,
        weather_code: 0,
        wind_speed_10m: 12,
      },
      daily: {
        time: ['2025-01-15'],
        weather_code: [0],
        temperature_2m_max: [22],
        temperature_2m_min: [15],
        sunrise: ['07:00'],
        sunset: ['17:00'],
        precipitation_sum: [0],
        precipitation_probability_max: [0],
        wind_speed_10m_max: [15],
      },
    };

    const mockWeather = {
      city: mockCity,
      current: {
        temperature: 20,
        weatherCode: 0,
        weatherDescription: 'Clear sky',
        windSpeed: 12,
        precipitation: 0,
        humidity: 65,
        timestamp: '2025-01-15T12:00',
      },
      daily: [
        {
          date: '2025-01-15',
          temperatureMax: 22,
          temperatureMin: 15,
          weatherCode: 0,
          weatherDescription: 'Clear sky',
          precipitationSum: 0,
          precipitationProbability: 0,
          windSpeedMax: 15,
          sunrise: '07:00',
          sunset: '17:00',
        },
      ],
      timezone: 'America/New_York',
    };

    it('should get weather by cityId', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);

      const result = await resolvers.Query.getWeather(null, { cityId: 12345 });

      expect(result).toEqual(mockWeather);
      expect(openMeteoService.getCityById).toHaveBeenCalledWith(12345);
      expect(openMeteoService.getWeatherForecast).toHaveBeenCalledWith(
        mockCity.latitude,
        mockCity.longitude,
        7
      );
    });

    it('should get weather by coordinates', async () => {
      (openMeteoService.getCityByCoordinates as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);

      const result = await resolvers.Query.getWeather(null, {
        latitude: 40.7128,
        longitude: -74.0060,
      });

      expect(result).toEqual(mockWeather);
      expect(openMeteoService.getCityByCoordinates).toHaveBeenCalledWith(40.7128, -74.0060);
    });

    it('should respect days parameter', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);

      await resolvers.Query.getWeather(null, { cityId: 12345, days: 3 });

      expect(openMeteoService.getWeatherForecast).toHaveBeenCalledWith(
        mockCity.latitude,
        mockCity.longitude,
        3
      );
    });

    it('should throw error when no location provided', async () => {
      await expect(
        resolvers.Query.getWeather(null, {})
      ).rejects.toThrow('Must provide either cityId or both latitude and longitude');
    });

    it('should throw error for invalid coordinates', async () => {
      await expect(
        resolvers.Query.getWeather(null, { latitude: 91, longitude: 0 })
      ).rejects.toThrow('Invalid coordinates');

      await expect(
        resolvers.Query.getWeather(null, { latitude: 0, longitude: 181 })
      ).rejects.toThrow('Invalid coordinates');
    });

    it('should throw error for invalid days', async () => {
      await expect(
        resolvers.Query.getWeather(null, { cityId: 12345, days: 0 })
      ).rejects.toThrow('Days must be between 1 and 16');

      await expect(
        resolvers.Query.getWeather(null, { cityId: 12345, days: 17 })
      ).rejects.toThrow('Days must be between 1 and 16');
    });

    it('should throw error when city not found', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(null);

      await expect(
        resolvers.Query.getWeather(null, { cityId: 99999 })
      ).rejects.toThrow('City with ID 99999 not found');
    });
  });

  describe('Query.getActivityRankings', () => {
    const mockForecast = {
      date: '2025-01-15',
      temperatureMax: 22,
      temperatureMin: 15,
      weatherCode: 0,
      weatherDescription: 'Clear sky',
      precipitationSum: 0,
      precipitationProbability: 0,
      windSpeedMax: 15,
      sunrise: '07:00',
      sunset: '17:00',
    };

    const mockWeather = {
      city: mockCity,
      current: {
        temperature: 20,
        weatherCode: 0,
        weatherDescription: 'Clear sky',
        windSpeed: 12,
        precipitation: 0,
        humidity: 65,
        timestamp: '2025-01-15T12:00',
      },
      daily: [mockForecast],
      timezone: 'America/New_York',
    };

    const mockRecommendations = [
      {
        activity: ActivityType.OUTDOOR_SIGHTSEEING,
        score: 95,
        reasoning: 'Perfect weather',
        suitability: SuitabilityLevel.EXCELLENT,
      },
      {
        activity: ActivityType.SURFING,
        score: 80,
        reasoning: 'Good conditions',
        suitability: SuitabilityLevel.GOOD,
      },
    ];

    const mockWeatherResponse = {
      latitude: 40.7128,
      longitude: -74.0060,
      timezone: 'America/New_York',
      current: {
        time: '2025-01-15T12:00',
        temperature_2m: 20,
        relative_humidity_2m: 65,
        precipitation: 0,
        weather_code: 0,
        wind_speed_10m: 12,
      },
      daily: {
        time: ['2025-01-15'],
        weather_code: [0],
        temperature_2m_max: [22],
        temperature_2m_min: [15],
        sunrise: ['07:00'],
        sunset: ['17:00'],
        precipitation_sum: [0],
        precipitation_probability_max: [0],
        wind_speed_10m_max: [15],
      },
    };

    it('should get activity rankings by cityId', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);
      (weatherService.getForecastByDate as jest.Mock).mockReturnValue(mockForecast);
      (activityRankingService.rankActivities as jest.Mock).mockReturnValue(mockRecommendations);

      const result = await resolvers.Query.getActivityRankings(null, { cityId: 12345 });

      expect(result).toBeDefined();
      expect(result?.city).toEqual(mockCity);
      expect(result?.recommendations).toEqual(mockRecommendations);
    });

    it('should get activity rankings by coordinates', async () => {
      (openMeteoService.getCityByCoordinates as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);
      (weatherService.getForecastByDate as jest.Mock).mockReturnValue(mockForecast);
      (activityRankingService.rankActivities as jest.Mock).mockReturnValue(mockRecommendations);

      const result = await resolvers.Query.getActivityRankings(null, {
        latitude: 40.7128,
        longitude: -74.0060,
      });

      expect(result).toBeDefined();
    });

    it('should use specified date', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);
      (weatherService.getForecastByDate as jest.Mock).mockReturnValue(mockForecast);
      (activityRankingService.rankActivities as jest.Mock).mockReturnValue(mockRecommendations);

      await resolvers.Query.getActivityRankings(null, {
        cityId: 12345,
        date: '2025-01-15',
      });

      expect(weatherService.getForecastByDate).toHaveBeenCalledWith(mockWeather, '2025-01-15');
    });

    it('should filter by requested activities', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);
      (weatherService.getForecastByDate as jest.Mock).mockReturnValue(mockForecast);
      (activityRankingService.rankActivities as jest.Mock).mockReturnValue(mockRecommendations);

      const activities = [ActivityType.SKIING, ActivityType.SURFING];
      await resolvers.Query.getActivityRankings(null, {
        cityId: 12345,
        activities,
      });

      expect(activityRankingService.rankActivities).toHaveBeenCalledWith(mockForecast, activities);
    });

    it('should throw error when no location provided', async () => {
      await expect(
        resolvers.Query.getActivityRankings(null, {})
      ).rejects.toThrow('Must provide either cityId or both latitude and longitude');
    });

    it('should throw error when forecast not found for date', async () => {
      (openMeteoService.getCityById as jest.Mock).mockResolvedValue(mockCity);
      (openMeteoService.getWeatherForecast as jest.Mock).mockResolvedValue(mockWeatherResponse);
      (weatherService.transformWeatherResponse as jest.Mock).mockReturnValue(mockWeather);
      (weatherService.getForecastByDate as jest.Mock).mockReturnValue(null);

      await expect(
        resolvers.Query.getActivityRankings(null, {
          cityId: 12345,
          date: '2025-01-20',
        })
      ).rejects.toThrow('No forecast available for date: 2025-01-20');
    });
  });
});

