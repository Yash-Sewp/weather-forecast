import axios, { AxiosInstance } from 'axios';
import {
  City,
  GeocodingResponse,
  WeatherResponse,
  GeocodingResult,
} from '../types';

/**
 * Service class for interacting with OpenMeteo API
 * Handles geocoding and weather data retrieval
 */
export class OpenMeteoService {
  private geocodingClient: AxiosInstance;
  private weatherClient: AxiosInstance;
  private cityCache: Map<number, City>;

  constructor() {
    this.geocodingClient = axios.create({
      baseURL: 'https://geocoding-api.open-meteo.com/v1',
      timeout: 10000,
    });

    this.weatherClient = axios.create({
      baseURL: 'https://api.open-meteo.com/v1',
      timeout: 10000,
    });

    this.cityCache = new Map();
  }

  /**
   * Search for cities by name using OpenMeteo Geocoding API
   */
  async searchCities(query: string, limit: number = 10): Promise<City[]> {
    try {
      const response = await this.geocodingClient.get<GeocodingResponse>('/search', {
        params: {
          name: query,
          count: limit,
          language: 'en',
          format: 'json',
        },
      });

      if (!response.data.results || response.data.results.length === 0) {
        return [];
      }

      const cities = response.data.results.map((result) => this.mapGeocodingResultToCity(result));
      
      // Cache cities for later use
      cities.forEach((city) => this.cityCache.set(city.id, city));

      return cities;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to search cities: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get city by ID from cache or fetch by coordinates
   */
  async getCityById(cityId: number): Promise<City | null> {
    if (this.cityCache.has(cityId)) {
      return this.cityCache.get(cityId)!;
    }
    return null;
  }

  /**
   * Get city by coordinates using reverse geocoding
   */
  async getCityByCoordinates(latitude: number, longitude: number): Promise<City | null> {
    try {
      const response = await this.geocodingClient.get<GeocodingResponse>('/search', {
        params: {
          latitude: latitude.toFixed(4),
          longitude: longitude.toFixed(4),
          count: 1,
          language: 'en',
          format: 'json',
        },
      });

      if (!response.data.results || response.data.results.length === 0) {
        // Create a synthetic city for coordinates without a match
        return {
          id: this.generateSyntheticId(latitude, longitude),
          name: `Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`,
          country: 'Unknown',
          countryCode: 'XX',
          latitude,
          longitude,
        };
      }

      const city = this.mapGeocodingResultToCity(response.data.results[0]);
      this.cityCache.set(city.id, city);
      return city;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to get city by coordinates: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get weather forecast for a location
   */
  async getWeatherForecast(
    latitude: number,
    longitude: number,
    days: number = 7
  ): Promise<WeatherResponse> {
    try {
      const response = await this.weatherClient.get<WeatherResponse>('/forecast', {
        params: {
          latitude: latitude.toFixed(4),
          longitude: longitude.toFixed(4),
          current: [
            'temperature_2m',
            'relative_humidity_2m',
            'precipitation',
            'weather_code',
            'wind_speed_10m',
          ].join(','),
          daily: [
            'weather_code',
            'temperature_2m_max',
            'temperature_2m_min',
            'sunrise',
            'sunset',
            'precipitation_sum',
            'precipitation_probability_max',
            'wind_speed_10m_max',
          ].join(','),
          forecast_days: days,
          timezone: 'auto',
        },
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to get weather forecast: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Map OpenMeteo geocoding result to internal City type
   */
  private mapGeocodingResultToCity(result: GeocodingResult): City {
    return {
      id: result.id,
      name: result.name,
      country: result.country,
      countryCode: result.country_code,
      latitude: result.latitude,
      longitude: result.longitude,
      population: result.population,
      timezone: result.timezone,
    };
  }

  /**
   * Generate a synthetic ID for coordinates without a city match
   */
  private generateSyntheticId(latitude: number, longitude: number): number {
    // Create a deterministic ID based on coordinates
    const latInt = Math.floor(latitude * 10000);
    const lonInt = Math.floor(longitude * 10000);
    return Math.abs(latInt * 100000 + lonInt);
  }

  /**
   * Clear the city cache (useful for testing)
   */
  clearCache(): void {
    this.cityCache.clear();
  }
}

// Export singleton instance
export const openMeteoService = new OpenMeteoService();

