# Example GraphQL Queries

This file contains ready-to-use example queries for testing the Travel Planning API.

## Basic Workflow

### 1. Search for Cities

Find cities to get their IDs for subsequent queries:

```graphql
query SearchNewYork {
  searchCities(query: "New York", limit: 5) {
    id
    name
    country
    countryCode
    latitude
    longitude
    population
    timezone
  }
}
```

```graphql
query SearchAspen {
  searchCities(query: "Aspen") {
    id
    name
    country
    latitude
    longitude
  }
}
```

### 2. Get Weather Forecast

#### Using City ID
```graphql
query WeatherByCityId {
  getWeather(cityId: 5128581) {  # New York City ID
    city {
      name
      country
    }
    current {
      temperature
      weatherDescription
      windSpeed
      precipitation
      humidity
      timestamp
    }
    daily {
      date
      temperatureMax
      temperatureMin
      weatherDescription
      precipitationSum
      precipitationProbability
      windSpeedMax
      sunrise
      sunset
    }
    timezone
  }
}
```

#### Using Coordinates
```graphql
query WeatherByCoordinates {
  getWeather(latitude: 40.7128, longitude: -74.0060, days: 5) {
    city {
      name
      country
    }
    current {
      temperature
      weatherDescription
    }
    daily {
      date
      temperatureMax
      temperatureMin
      weatherDescription
    }
  }
}
```

### 3. Get Activity Rankings

#### All Activities for Today
```graphql
query ActivityRankingsToday {
  getActivityRankings(cityId: 5128581) {
    city {
      name
      country
    }
    date
    weather {
      temperatureMax
      temperatureMin
      weatherDescription
      precipitationSum
      windSpeedMax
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

#### Specific Activities
```graphql
query SkiingAndSurfing {
  getActivityRankings(
    cityId: 5128581,
    activities: [SKIING, SURFING]
  ) {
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

#### By Coordinates and Date
```graphql
query ActivityByCoordinatesAndDate {
  getActivityRankings(
    latitude: 39.1911,
    longitude: -106.8175,  # Aspen, CO coordinates
    date: "2025-01-20"
  ) {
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

## Advanced Queries

### Combined Query with Multiple Operations

```graphql
query CompleteWorkflow {
  # Search for cities
  cities: searchCities(query: "Tokyo") {
    id
    name
    country
  }
  
  # Get weather for New York
  weather: getWeather(cityId: 5128581, days: 3) {
    city {
      name
    }
    current {
      temperature
      weatherDescription
    }
    daily {
      date
      temperatureMax
      temperatureMin
      weatherDescription
    }
  }
  
  # Get activity rankings
  activities: getActivityRankings(cityId: 5128581) {
    city {
      name
    }
    recommendations {
      activity
      score
      suitability
    }
  }
}
```

### Minimal Query (Only Required Fields)

```graphql
query Minimal {
  searchCities(query: "Paris") {
    id
    name
    country
  }
}
```

### Detailed Query (All Available Fields)

```graphql
query DetailedActivityRankings {
  getActivityRankings(
    latitude: 35.6762,
    longitude: 139.6503,  # Tokyo
    activities: [OUTDOOR_SIGHTSEEING, INDOOR_SIGHTSEEING]
  ) {
    city {
      id
      name
      country
      countryCode
      latitude
      longitude
      population
      timezone
    }
    date
    weather {
      date
      temperatureMax
      temperatureMin
      weatherCode
      weatherDescription
      precipitationSum
      precipitationProbability
      windSpeedMax
      sunrise
      sunset
    }
    recommendations {
      activity
      score
      reasoning
      suitability
    }
  }
}
```

## Test Scenarios

### Scenario 1: Planning a Ski Trip

```graphql
# Step 1: Find ski destinations
query FindSkiResorts {
  aspen: searchCities(query: "Aspen", limit: 1) {
    id
    name
    country
  }
  whistler: searchCities(query: "Whistler", limit: 1) {
    id
    name
    country
  }
  chamonix: searchCities(query: "Chamonix", limit: 1) {
    id
    name
    country
  }
}

# Step 2: Check skiing conditions (use IDs from step 1)
query SkiConditions {
  getActivityRankings(cityId: 5412199, activities: [SKIING]) {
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

### Scenario 2: Beach Vacation Planning

```graphql
# Find coastal cities
query BeachDestinations {
  searchCities(query: "Miami") {
    id
    name
    latitude
    longitude
  }
}

# Check surfing and outdoor conditions
query BeachActivities {
  getActivityRankings(
    cityId: 4164138,  # Miami
    activities: [SURFING, OUTDOOR_SIGHTSEEING]
  ) {
    city {
      name
    }
    weather {
      temperatureMax
      temperatureMin
      weatherDescription
      windSpeedMax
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

### Scenario 3: City Tourism

```graphql
query CityTourism {
  searchCities(query: "Paris") {
    id
    name
    country
  }
}

query ParisActivities {
  getActivityRankings(
    cityId: 2988507,
    activities: [OUTDOOR_SIGHTSEEING, INDOOR_SIGHTSEEING]
  ) {
    city {
      name
    }
    date
    weather {
      temperatureMax
      temperatureMin
      weatherDescription
      precipitationSum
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

## Error Handling Examples

### Invalid Input

```graphql
# Empty query - will return error
query InvalidSearch {
  searchCities(query: "") {
    id
    name
  }
}

# Invalid limit - will return error
query InvalidLimit {
  searchCities(query: "London", limit: 200) {
    id
    name
  }
}

# Missing required parameters - will return error
query MissingLocation {
  getWeather(days: 5) {
    city {
      name
    }
  }
}

# Invalid coordinates - will return error
query InvalidCoordinates {
  getWeather(latitude: 100, longitude: 200) {
    city {
      name
    }
  }
}
```

## Performance Optimization Tips

1. **Request only the fields you need** - GraphQL allows you to specify exactly which fields to return
2. **Use cityId when possible** - It's faster than searching by name or coordinates each time
3. **Combine multiple queries** - Use query aliases to fetch multiple data points in one request
4. **Limit result sets** - Use the `limit` parameter for city searches
5. **Specify forecast days** - Request only the number of forecast days you need

## Common Use Cases

### Use Case: "What should I do today?"
```graphql
query WhatToDoToday {
  getActivityRankings(latitude: 40.7128, longitude: -74.0060) {
    recommendations {
      activity
      score
      suitability
      reasoning
    }
  }
}
```

### Use Case: "Where should I go skiing next week?"
```graphql
query BestSkiResorts {
  aspen: getActivityRankings(
    latitude: 39.1911,
    longitude: -106.8175,
    date: "2025-01-22",
    activities: [SKIING]
  ) {
    city { name }
    recommendations { score suitability }
  }
  
  whistler: getActivityRankings(
    latitude: 50.1163,
    longitude: -122.9574,
    date: "2025-01-22",
    activities: [SKIING]
  ) {
    city { name }
    recommendations { score suitability }
  }
}
```

### Use Case: "Show me the 7-day forecast"
```graphql
query SevenDayForecast {
  getWeather(cityId: 5128581, days: 7) {
    city {
      name
    }
    daily {
      date
      temperatureMax
      temperatureMin
      weatherDescription
      precipitationProbability
    }
  }
}
```

