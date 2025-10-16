# Travel Planning API

A scalable GraphQL API for travel planning with weather-based activity recommendations. Built with Node.js, TypeScript, and Apollo Server, this API integrates with OpenMeteo to provide city search, weather forecasts, and intelligent activity rankings.

## 🚀 Features

- **Dynamic City Search**: Find cities worldwide with partial or complete name matching
- **Weather Forecasts**: Get detailed current and 7-day weather forecasts for any location
- **Activity Recommendations**: Receive intelligent activity rankings based on weather conditions
  - Skiing
  - Surfing
  - Indoor Sightseeing
  - Outdoor Sightseeing

## 📋 Table of Contents

- [Getting Started](#getting-started)
- [Architecture](#architecture)
- [GraphQL Schema](#graphql-schema)
- [Example Queries](#example-queries)
- [Testing](#testing)
- [Design Decisions](#design-decisions)
- [Omissions & Trade-offs](#omissions--trade-offs)
- [Future Improvements](#future-improvements)

## 🏁 Getting Started

### Prerequisites

- Node.js 18+ and npm
- No API keys required (OpenMeteo is free and open)

### Installation

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Build for production
npm run build

# Start production server
npm start
```

The server will start on `http://localhost:4000` with GraphQL Playground available for interactive testing.

### Docker Deployment

For containerized deployment:

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build manually
docker build -t travel-planning-api .
docker run -p 4000:4000 travel-planning-api

# Stop the container
docker-compose down
```

## 🏗️ Architecture

### High-Level Design

```
┌─────────────────────────────────────────────────────────────┐
│                     GraphQL Layer (Apollo)                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Schema & Type Definitions                │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                    Resolvers                          │   │
│  │  - Input validation                                   │   │
│  │  - Error handling                                     │   │
│  │  - Orchestration                                      │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Service Layer                           │
│  ┌───────────────┐  ┌────────────────┐  ┌────────────────┐ │
│  │  OpenMeteo    │  │ Weather        │  │ Activity       │ │
│  │  Service      │  │ Service        │  │ Ranking        │ │
│  │               │  │                │  │ Service        │ │
│  │ - Geocoding   │  │ - Transform    │  │ - Evaluate     │ │
│  │ - Weather API │  │ - Map codes    │  │ - Score        │ │
│  │ - Caching     │  │ - Parse data   │  │ - Rank         │ │
│  └───────────────┘  └────────────────┘  └────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │  OpenMeteo API   │
                    │  (External)      │
                    └──────────────────┘
```

### Layer Responsibilities

#### 1. **GraphQL Layer** (`src/schema/`, `src/resolvers/`)
- **Schema Definition**: Type-safe GraphQL schema with clear documentation
- **Resolvers**: Handle query orchestration, validation, and error handling
- **Type Safety**: TypeScript interfaces matching GraphQL types

#### 2. **Service Layer** (`src/services/`)
- **OpenMeteoService**: Manages all external API interactions
  - Geocoding and city search
  - Weather data retrieval
  - City caching to reduce API calls
  - Coordinate-based reverse geocoding
  
- **WeatherService**: Transforms and processes weather data
  - Maps WMO weather codes to human-readable descriptions
  - Transforms API responses to internal types
  - Date-based forecast filtering

- **ActivityRankingService**: Core business logic for activity recommendations
  - Analyzes weather conditions (temperature, precipitation, wind, etc.)
  - Scores activities based on suitability (0-100)
  - Provides reasoning for recommendations
  - Assigns suitability levels (EXCELLENT, GOOD, MODERATE, POOR, NOT_RECOMMENDED)

### Separation of Concerns

```typescript
// Clear boundaries between layers:

// 1. External API interaction
openMeteoService.getWeatherForecast() → Raw API response

// 2. Data transformation
weatherService.transformWeatherResponse() → Internal Weather type

// 3. Business logic
activityRankingService.rankActivities() → Scored recommendations

// 4. GraphQL orchestration
resolvers.Query.getActivityRankings() → Coordinates all services
```

## 📊 GraphQL Schema

### Core Types

#### City
```graphql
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
```

#### Weather
```graphql
type Weather {
  city: City!
  current: CurrentWeather!
  daily: [DailyForecast!]!
  timezone: String!
}

type CurrentWeather {
  temperature: Float!
  weatherCode: Int!
  weatherDescription: String!
  windSpeed: Float!
  precipitation: Float!
  humidity: Int!
  timestamp: String!
}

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
```

#### Activity Recommendations
```graphql
type ActivityRanking {
  city: City!
  date: String!
  weather: DailyForecast!
  recommendations: [ActivityRecommendation!]!
}

type ActivityRecommendation {
  activity: ActivityType!
  score: Float!
  reasoning: String!
  suitability: SuitabilityLevel!
}

enum ActivityType {
  SKIING
  SURFING
  INDOOR_SIGHTSEEING
  OUTDOOR_SIGHTSEEING
}

enum SuitabilityLevel {
  EXCELLENT
  GOOD
  MODERATE
  POOR
  NOT_RECOMMENDED
}
```

### Queries

```graphql
type Query {
  # Search for cities by name
  searchCities(query: String!, limit: Int = 10): [City!]!

  # Get weather forecast
  getWeather(
    cityId: Int
    latitude: Float
    longitude: Float
    days: Int = 7
  ): Weather

  # Get activity recommendations
  getActivityRankings(
    cityId: Int
    latitude: Float
    longitude: Float
    date: String
    activities: [ActivityType!]
  ): ActivityRanking
}
```

## 💡 Example Queries

### 1. Search for Cities

```graphql
query SearchCities {
  searchCities(query: "Tokyo", limit: 5) {
    id
    name
    country
    latitude
    longitude
    population
  }
}
```

### 2. Get Weather Forecast

```graphql
query GetWeather {
  getWeather(cityId: 1850147) {
    city {
      name
      country
    }
    current {
      temperature
      weatherDescription
      windSpeed
      humidity
    }
    daily {
      date
      temperatureMax
      temperatureMin
      weatherDescription
      precipitationSum
    }
  }
}
```

### 3. Get Activity Rankings

```graphql
query GetActivityRankings {
  getActivityRankings(cityId: 1850147, date: "2025-01-15") {
    city {
      name
    }
    date
    weather {
      temperatureMax
      temperatureMin
      weatherDescription
    }
    recommendations {
      activity
      score
      suitability
      reasoning
    }
  }
}
```

### 4. Complex Query Workflow

```graphql
# Step 1: Search for a city
query Step1 {
  searchCities(query: "Aspen") {
    id
    name
    country
  }
}

# Step 2: Get activity recommendations using cityId from step 1
query Step2 {
  getActivityRankings(cityId: 5412199) {
    city {
      name
    }
    recommendations {
      activity
      score
      suitability
      reasoning
    }
  }
}
```

## 🧪 Testing

### Test Strategy

The project includes comprehensive unit and integration tests:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage
```

### Test Coverage

- **Unit Tests** (Service Layer):
  - `activityRankingService.test.ts`: Tests scoring logic for all activities
  - `weatherService.test.ts`: Tests data transformation and weather code mapping

- **Integration Tests** (Resolver Layer):
  - `resolvers.test.ts`: Tests GraphQL query execution with mocked services
  - Validates input validation and error handling

### Coverage Goals

- **70%+ coverage** across all metrics (branches, functions, lines, statements)
- Focus on critical business logic (activity ranking algorithms)
- Edge cases and error scenarios

## 🎯 Design Decisions

### 1. **TypeScript**
- **Why**: Type safety prevents runtime errors and improves maintainability
- **Benefit**: GraphQL types mirror TypeScript interfaces for consistency

### 2. **Apollo Server**
- **Why**: Industry-standard GraphQL server with excellent DX
- **Benefit**: Built-in error handling, introspection, and playground

### 3. **Service Layer Pattern**
- **Why**: Separates concerns (API, business logic, data transformation)
- **Benefit**: Testable, maintainable, and follows SOLID principles

### 4. **City ID Caching**
- **Why**: Subsequent queries can use cityId instead of re-searching
- **Benefit**: Reduces API calls and improves performance
- **Trade-off**: In-memory cache (see limitations below)

### 5. **Activity Scoring Algorithm**
- **Why**: Domain-specific logic that considers multiple weather factors
- **Implementation**: 
  - Base score + modifiers for each weather factor
  - Activity-specific ideal conditions (e.g., skiing needs cold + snow)
  - Human-readable reasoning for transparency
- **Benefit**: Explainable recommendations

### 6. **Dual Location Support**
- **Why**: Support both city search workflow and direct coordinate queries
- **Benefit**: Flexibility for different client use cases

### 7. **Weather Code Mapping**
- **Why**: WMO codes (0-99) are not user-friendly
- **Benefit**: Human-readable descriptions improve UX

## ⚠️ Omissions & Trade-offs

### What Was Skipped

1. **Authentication/Authorization**
   - **Why**: Not required for MVP; adds complexity
   - **Impact**: API is publicly accessible
   - **Future**: Add API keys or OAuth2

2. **Rate Limiting**
   - **Why**: Time constraint; OpenMeteo is generous with limits
   - **Impact**: Potential abuse or hitting API limits
   - **Future**: Implement redis-based rate limiting

3. **Database**
   - **Why**: OpenMeteo is the source of truth; no user data
   - **Impact**: In-memory city cache is volatile
   - **Future**: Redis for persistent caching

4. **Mutation Operations**
   - **Why**: Read-only API; weather data is external
   - **Impact**: No user preferences or saved searches
   - **Future**: Add user favorites, trip planning mutations

5. **Pagination**
   - **Why**: City search has configurable limit (sufficient for MVP)
   - **Impact**: Large result sets could be unwieldy
   - **Future**: Cursor-based pagination

6. **GraphQL Subscriptions**
   - **Why**: Weather updates aren't real-time critical
   - **Impact**: Clients must poll for updates
   - **Future**: Real-time weather alerts via subscriptions

7. **Advanced Error Tracking**
   - **Why**: Basic error handling sufficient for MVP
   - **Impact**: No error aggregation or monitoring
   - **Future**: Integrate Sentry or similar

8. **Internationalization**
   - **Why**: OpenMeteo defaults to English
   - **Impact**: Single language support
   - **Future**: Accept language parameter

9. **Comprehensive Integration Tests with Real API**
   - **Why**: Tests use mocks to avoid API dependency
   - **Impact**: Real API behavior not fully validated
   - **Future**: Separate E2E test suite with real API calls

10. **Historical Weather Data**
    - **Why**: Focus on forecasting for planning
    - **Impact**: Can't analyze past weather trends
    - **Future**: Add historical data queries

### Trade-offs Made

| Decision | Benefit | Cost |
|----------|---------|------|
| In-memory cache | Simple, no dependencies | Lost on restart, not distributed |
| Synchronous API calls | Easier to reason about | Could be parallelized for speed |
| Fixed scoring algorithm | Predictable, testable | Not personalized to user preferences |
| No database | Simpler architecture | Can't store user data or preferences |
| Single API provider | Consistent data source | Single point of failure |

## 🚀 Future Improvements

### Short-term (1-2 weeks)

1. **Persistent Caching**
   - Implement Redis for city and weather caching
   - Add TTL-based cache invalidation
   - **Benefit**: Reduce API calls by 80%+

2. **Rate Limiting**
   - Per-IP rate limits using express-rate-limit
   - Different tiers for different endpoints
   - **Benefit**: Prevent abuse and manage costs

3. **Enhanced Error Handling**
   - Structured error codes
   - Detailed error messages for debugging
   - Retry logic for transient failures
   - **Benefit**: Better DX and reliability

4. **API Response Caching**
   - HTTP cache headers
   - CDN integration for static responses
   - **Benefit**: Lower latency for repeated queries

### Medium-term (1-2 months)

5. **User Preferences**
   - Store preferred activities
   - Temperature unit preferences (Celsius/Fahrenheit)
   - Personalized scoring weights
   - **Benefit**: More relevant recommendations

6. **Multi-day Trip Planning**
   - Analyze weather trends across date ranges
   - Suggest optimal dates for activities
   - Compare multiple destinations
   - **Benefit**: Richer planning experience

7. **Additional Data Sources**
   - Combine multiple weather APIs for redundancy
   - Add travel advisories, local events
   - Include seasonal considerations
   - **Benefit**: More comprehensive recommendations

8. **GraphQL Dataloader**
   - Batch and cache requests within a single query
   - Prevent N+1 query problems
   - **Benefit**: Significant performance improvement

### Long-term (3+ months)

9. **Machine Learning**
   - Learn from user feedback on recommendations
   - Improve activity scoring based on historical accuracy
   - Personalized models per user
   - **Benefit**: Continuously improving recommendations

10. **Mobile-Specific Optimizations**
    - Compressed responses
    - Sparse fieldset support
    - Offline-first strategies
    - **Benefit**: Better mobile experience

11. **Real-time Features**
    - Weather alert subscriptions
    - Collaborative trip planning
    - Live activity updates from other travelers
    - **Benefit**: More engaging, social experience

12. **Analytics & Monitoring**
    - Query performance tracking
    - Popular destinations/activities
    - Error rate monitoring
    - User behavior insights
    - **Benefit**: Data-driven improvements

## 📚 Technology Stack

| Category | Technology | Version | Reason |
|----------|-----------|---------|--------|
| Runtime | Node.js | 18+ | Modern JS features, wide adoption |
| Language | TypeScript | 5.3+ | Type safety, better DX |
| GraphQL Server | Apollo Server | 4.10+ | Industry standard, excellent DX |
| Testing | Jest | 29+ | Comprehensive testing framework |
| HTTP Client | Axios | 1.6+ | Reliable, well-maintained |
| Code Quality | ESLint | 8+ | Enforce code standards |

## 🔧 Development

### Project Structure

```
travel-planning/
├── src/
│   ├── schema/
│   │   └── typeDefs.ts          # GraphQL schema definition
│   ├── resolvers/
│   │   ├── index.ts             # Query resolvers
│   │   └── __tests__/           # Resolver tests
│   ├── services/
│   │   ├── openMeteoService.ts  # External API integration
│   │   ├── weatherService.ts    # Weather data transformation
│   │   ├── activityRankingService.ts  # Business logic
│   │   └── __tests__/           # Service tests
│   ├── types/
│   │   └── index.ts             # TypeScript type definitions
│   └── index.ts                 # Server entry point
├── package.json
├── tsconfig.json
├── jest.config.js
└── README.md
```

### Code Quality

```bash
# Lint code
npm run lint

# Build TypeScript
npm run build

# Run in development with hot reload
npm run dev
```

## 📝 API Documentation

The GraphQL schema is self-documenting. When the server is running, visit:
- **GraphQL Playground**: `http://localhost:4000`
- **Schema Introspection**: Available in playground sidebar

## 🤝 Contributing

While this is a demonstration project, the architecture supports:
- Adding new activity types (extend `ActivityType` enum and scoring logic)
- Adding new data sources (implement service interface)
- Extending weather data (add fields to types and transformers)

## 📄 License

MIT

## 🙏 Acknowledgments

- **OpenMeteo**: Free, open weather API with excellent coverage
- **Apollo GraphQL**: Best-in-class GraphQL server implementation
- **TypeScript**: Making JavaScript development enjoyable

---

**Built as a demonstration of clean architecture, thoughtful design, and modern Node.js best practices.**

