// City and Location Types
export interface City {
  id: number;
  name: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  population?: number;
  timezone?: string;
}

// Weather Types
export interface CurrentWeather {
  temperature: number;
  weatherCode: number;
  weatherDescription: string;
  windSpeed: number;
  precipitation: number;
  humidity: number;
  timestamp: string;
}

export interface DailyForecast {
  date: string;
  temperatureMax: number;
  temperatureMin: number;
  weatherCode: number;
  weatherDescription: string;
  precipitationSum: number;
  precipitationProbability: number;
  windSpeedMax: number;
  sunrise: string;
  sunset: string;
}

export interface Weather {
  city: City;
  current: CurrentWeather;
  daily: DailyForecast[];
  timezone: string;
}

// Activity Types
export enum ActivityType {
  SKIING = 'SKIING',
  SURFING = 'SURFING',
  INDOOR_SIGHTSEEING = 'INDOOR_SIGHTSEEING',
  OUTDOOR_SIGHTSEEING = 'OUTDOOR_SIGHTSEEING',
}

export enum SuitabilityLevel {
  EXCELLENT = 'EXCELLENT',
  GOOD = 'GOOD',
  MODERATE = 'MODERATE',
  POOR = 'POOR',
  NOT_RECOMMENDED = 'NOT_RECOMMENDED',
}

export interface ActivityRecommendation {
  activity: ActivityType;
  score: number;
  reasoning: string;
  suitability: SuitabilityLevel;
}

export interface ActivityRanking {
  city: City;
  date: string;
  weather: DailyForecast;
  recommendations: ActivityRecommendation[];
}

// API Response Types (for OpenMeteo)
export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  population?: number;
  timezone?: string;
}

export interface GeocodingResponse {
  results?: GeocodingResult[];
  generationtime_ms?: number;
}

export interface WeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
  };
}

// Query Input Types
export interface SearchCitiesInput {
  query: string;
  limit?: number;
}

export interface WeatherInput {
  cityId?: number;
  latitude?: number;
  longitude?: number;
  days?: number;
}

export interface ActivityRankingInput {
  cityId?: number;
  latitude?: number;
  longitude?: number;
  date?: string;
  activities?: ActivityType[];
}

