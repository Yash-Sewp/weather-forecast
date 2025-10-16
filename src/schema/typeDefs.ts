import { gql } from 'graphql-tag';

export const typeDefs = gql`
  """
  A city location with geographic coordinates
  """
  type City {
    id: Int!
    name: String!
    country: String!
    countryCode: String!
    latitude: Float!
    longitude: Float!
    population: Int
    timezone: String
  }

  """
  Current weather conditions for a location
  """
  type CurrentWeather {
    temperature: Float!
    weatherCode: Int!
    weatherDescription: String!
    windSpeed: Float!
    precipitation: Float!
    humidity: Int!
    timestamp: String!
  }

  """
  Daily weather forecast
  """
  type DailyForecast {
    date: String!
    temperatureMax: Float!
    temperatureMin: Float!
    weatherCode: Int!
    weatherDescription: String!
    precipitationSum: Float!
    precipitationProbability: Int!
    windSpeedMax: Float!
    sunrise: String!
    sunset: String!
  }

  """
  Complete weather information for a location
  """
  type Weather {
    city: City!
    current: CurrentWeather!
    daily: [DailyForecast!]!
    timezone: String!
  }

  """
  Activity recommendation with suitability score
  """
  type ActivityRecommendation {
    activity: ActivityType!
    score: Float!
    reasoning: String!
    suitability: SuitabilityLevel!
  }

  """
  Types of activities available
  """
  enum ActivityType {
    SKIING
    SURFING
    INDOOR_SIGHTSEEING
    OUTDOOR_SIGHTSEEING
  }

  """
  Suitability levels for activities
  """
  enum SuitabilityLevel {
    EXCELLENT
    GOOD
    MODERATE
    POOR
    NOT_RECOMMENDED
  }

  """
  Ranked activities based on weather conditions
  """
  type ActivityRanking {
    city: City!
    date: String!
    weather: DailyForecast!
    recommendations: [ActivityRecommendation!]!
  }

  """
  Query root type
  """
  type Query {
    """
    Search for cities by name (supports partial matches)
    Returns up to 10 results by default
    """
    searchCities(
      query: String!
      limit: Int = 10
    ): [City!]!

    """
    Get weather forecast for a specific city
    """
    getWeather(
      cityId: Int
      latitude: Float
      longitude: Float
      days: Int = 7
    ): Weather

    """
    Get activity recommendations based on weather forecast
    Optionally filter by specific activity types
    """
    getActivityRankings(
      cityId: Int
      latitude: Float
      longitude: Float
      date: String
      activities: [ActivityType!]
    ): ActivityRanking
  }

  """
  Schema root
  """
  schema {
    query: Query
  }
`;

