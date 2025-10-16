import { GraphQLError } from 'graphql';
import { openMeteoService } from '../services/openMeteoService';
import { weatherService } from '../services/weatherService';
import { activityRankingService } from '../services/activityRankingService';
import {
  SearchCitiesInput,
  WeatherInput,
  ActivityRankingInput,
  City,
  Weather,
  ActivityRanking,
} from '../types';

/**
 * GraphQL Resolvers
 * Implements the query resolvers for the travel planning API
 */
export const resolvers = {
  Query: {
    /**
     * Search for cities by name
     */
    searchCities: async (
      _parent: unknown,
      args: SearchCitiesInput
    ): Promise<City[]> => {
      const { query, limit = 10 } = args;

      // Validation
      if (!query || query.trim().length === 0) {
        throw new GraphQLError('Query parameter is required and cannot be empty', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      if (limit < 1 || limit > 100) {
        throw new GraphQLError('Limit must be between 1 and 100', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      try {
        const cities = await openMeteoService.searchCities(query, limit);
        return cities;
      } catch (error) {
        throw new GraphQLError('Failed to search cities', {
          extensions: {
            code: 'EXTERNAL_API_ERROR',
            originalError: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      }
    },

    /**
     * Get weather forecast for a city
     */
    getWeather: async (
      _parent: unknown,
      args: WeatherInput
    ): Promise<Weather | null> => {
      const { cityId, latitude, longitude, days = 7 } = args;

      // Validation: Must provide either cityId or coordinates
      if (!cityId && (latitude === undefined || longitude === undefined)) {
        throw new GraphQLError(
          'Must provide either cityId or both latitude and longitude',
          {
            extensions: { code: 'BAD_USER_INPUT' },
          }
        );
      }

      if (days < 1 || days > 16) {
        throw new GraphQLError('Days must be between 1 and 16', {
          extensions: { code: 'BAD_USER_INPUT' },
        });
      }

      try {
        let city: City | null = null;
        let lat: number;
        let lon: number;

        if (cityId) {
          // Get city from cache
          city = await openMeteoService.getCityById(cityId);
          if (!city) {
            throw new GraphQLError(`City with ID ${cityId} not found. Search for cities first.`, {
              extensions: { code: 'NOT_FOUND' },
            });
          }
          lat = city.latitude;
          lon = city.longitude;
        } else {
          // Use provided coordinates
          lat = latitude!;
          lon = longitude!;

          // Validate coordinates
          if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new GraphQLError('Invalid coordinates', {
              extensions: { code: 'BAD_USER_INPUT' },
            });
          }

          // Try to get city info for these coordinates
          city = await openMeteoService.getCityByCoordinates(lat, lon);
        }

        if (!city) {
          throw new GraphQLError('Could not resolve location', {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        // Fetch weather data
        const weatherResponse = await openMeteoService.getWeatherForecast(lat, lon, days);
        const weather = weatherService.transformWeatherResponse(city, weatherResponse);

        return weather;
      } catch (error) {
        if (error instanceof GraphQLError) {
          throw error;
        }
        throw new GraphQLError('Failed to get weather data', {
          extensions: {
            code: 'EXTERNAL_API_ERROR',
            originalError: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      }
    },

    /**
     * Get activity rankings based on weather
     */
    getActivityRankings: async (
      _parent: unknown,
      args: ActivityRankingInput
    ): Promise<ActivityRanking | null> => {
      const { cityId, latitude, longitude, date, activities } = args;

      // Validation: Must provide either cityId or coordinates
      if (!cityId && (latitude === undefined || longitude === undefined)) {
        throw new GraphQLError(
          'Must provide either cityId or both latitude and longitude',
          {
            extensions: { code: 'BAD_USER_INPUT' },
          }
        );
      }

      try {
        let city: City | null = null;
        let lat: number;
        let lon: number;

        if (cityId) {
          city = await openMeteoService.getCityById(cityId);
          if (!city) {
            throw new GraphQLError(`City with ID ${cityId} not found. Search for cities first.`, {
              extensions: { code: 'NOT_FOUND' },
            });
          }
          lat = city.latitude;
          lon = city.longitude;
        } else {
          lat = latitude!;
          lon = longitude!;

          // Validate coordinates
          if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new GraphQLError('Invalid coordinates', {
              extensions: { code: 'BAD_USER_INPUT' },
            });
          }

          city = await openMeteoService.getCityByCoordinates(lat, lon);
        }

        if (!city) {
          throw new GraphQLError('Could not resolve location', {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        // Fetch weather data (7 days forecast to have options)
        const weatherResponse = await openMeteoService.getWeatherForecast(lat, lon, 7);
        const weather = weatherService.transformWeatherResponse(city, weatherResponse);

        // Determine which date to use
        let targetDate = date;
        if (!targetDate) {
          // Default to today (first day in forecast)
          targetDate = weather.daily[0].date;
        }

        // Find the forecast for the target date
        const forecast = weatherService.getForecastByDate(weather, targetDate);
        if (!forecast) {
          throw new GraphQLError(`No forecast available for date: ${targetDate}`, {
            extensions: { code: 'NOT_FOUND' },
          });
        }

        // Rank activities
        const recommendations = activityRankingService.rankActivities(forecast, activities);

        return {
          city,
          date: targetDate,
          weather: forecast,
          recommendations,
        };
      } catch (error) {
        if (error instanceof GraphQLError) {
          throw error;
        }
        throw new GraphQLError('Failed to get activity rankings', {
          extensions: {
            code: 'EXTERNAL_API_ERROR',
            originalError: error instanceof Error ? error.message : 'Unknown error',
          },
        });
      }
    },
  },
};

