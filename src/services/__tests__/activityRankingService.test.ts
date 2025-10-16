import { activityRankingService } from '../activityRankingService';
import { DailyForecast, ActivityType, SuitabilityLevel } from '../../types';

describe('ActivityRankingService', () => {
  const createMockForecast = (overrides: Partial<DailyForecast> = {}): DailyForecast => ({
    date: '2025-01-15',
    temperatureMax: 20,
    temperatureMin: 10,
    weatherCode: 0,
    weatherDescription: 'Clear sky',
    precipitationSum: 0,
    precipitationProbability: 0,
    windSpeedMax: 10,
    sunrise: '07:00',
    sunset: '17:00',
    ...overrides,
  });

  describe('rankActivities', () => {
    it('should return all activities when none specified', () => {
      const forecast = createMockForecast();
      const rankings = activityRankingService.rankActivities(forecast);

      expect(rankings).toHaveLength(4);
      expect(rankings.map(r => r.activity)).toContain(ActivityType.SKIING);
      expect(rankings.map(r => r.activity)).toContain(ActivityType.SURFING);
      expect(rankings.map(r => r.activity)).toContain(ActivityType.INDOOR_SIGHTSEEING);
      expect(rankings.map(r => r.activity)).toContain(ActivityType.OUTDOOR_SIGHTSEEING);
    });

    it('should return only requested activities', () => {
      const forecast = createMockForecast();
      const rankings = activityRankingService.rankActivities(forecast, [
        ActivityType.SKIING,
        ActivityType.SURFING,
      ]);

      expect(rankings).toHaveLength(2);
      expect(rankings.map(r => r.activity)).toEqual([
        ActivityType.SURFING,
        ActivityType.SKIING,
      ]);
    });

    it('should sort activities by score in descending order', () => {
      const forecast = createMockForecast({ temperatureMax: 20, temperatureMin: 15 });
      const rankings = activityRankingService.rankActivities(forecast);

      for (let i = 0; i < rankings.length - 1; i++) {
        expect(rankings[i].score).toBeGreaterThanOrEqual(rankings[i + 1].score);
      }
    });

    it('should include score, reasoning, and suitability for each activity', () => {
      const forecast = createMockForecast();
      const rankings = activityRankingService.rankActivities(forecast);

      rankings.forEach(ranking => {
        expect(ranking).toHaveProperty('activity');
        expect(ranking).toHaveProperty('score');
        expect(ranking).toHaveProperty('reasoning');
        expect(ranking).toHaveProperty('suitability');
        expect(ranking.score).toBeGreaterThanOrEqual(0);
        expect(ranking.score).toBeLessThanOrEqual(100);
        expect(ranking.reasoning).toBeTruthy();
      });
    });
  });

  describe('Skiing evaluation', () => {
    it('should rank skiing highly in cold, snowy conditions', () => {
      const forecast = createMockForecast({
        temperatureMax: -5,
        temperatureMin: -10,
        weatherCode: 71, // Snow
        windSpeedMax: 15,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.SKIING]);
      const skiing = rankings[0];

      expect(skiing.score).toBeGreaterThan(70);
      expect(skiing.suitability).toBe(SuitabilityLevel.GOOD);
    });

    it('should rank skiing poorly in warm conditions', () => {
      const forecast = createMockForecast({
        temperatureMax: 15,
        temperatureMin: 10,
        weatherCode: 0,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.SKIING]);
      const skiing = rankings[0];

      expect(skiing.score).toBeLessThan(50);
    });

    it('should penalize skiing for high winds', () => {
      const goodForecast = createMockForecast({
        temperatureMax: -5,
        temperatureMin: -10,
        windSpeedMax: 15,
      });

      const badForecast = createMockForecast({
        temperatureMax: -5,
        temperatureMin: -10,
        windSpeedMax: 45,
      });

      const goodRankings = activityRankingService.rankActivities(goodForecast, [ActivityType.SKIING]);
      const badRankings = activityRankingService.rankActivities(badForecast, [ActivityType.SKIING]);

      expect(goodRankings[0].score).toBeGreaterThan(badRankings[0].score);
    });
  });

  describe('Surfing evaluation', () => {
    it('should rank surfing highly in warm, windy conditions', () => {
      const forecast = createMockForecast({
        temperatureMax: 25,
        temperatureMin: 20,
        weatherCode: 1, // Mainly clear
        windSpeedMax: 20,
        precipitationSum: 0,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.SURFING]);
      const surfing = rankings[0];

      expect(surfing.score).toBeGreaterThan(70);
      expect(surfing.suitability).toBeOneOf([SuitabilityLevel.GOOD, SuitabilityLevel.EXCELLENT]);
    });

    it('should penalize surfing for storms', () => {
      const forecast = createMockForecast({
        temperatureMax: 25,
        temperatureMin: 20,
        weatherCode: 95, // Thunderstorm
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.SURFING]);
      const surfing = rankings[0];

      expect(surfing.score).toBeLessThan(40);
    });

    it('should penalize surfing for extreme winds', () => {
      const forecast = createMockForecast({
        temperatureMax: 25,
        temperatureMin: 20,
        windSpeedMax: 50,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.SURFING]);
      const surfing = rankings[0];

      expect(surfing.score).toBeLessThan(60);
    });
  });

  describe('Indoor Sightseeing evaluation', () => {
    it('should rank indoor sightseeing highly when raining', () => {
      const forecast = createMockForecast({
        precipitationSum: 15,
        weatherCode: 63, // Moderate rain
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.INDOOR_SIGHTSEEING]);
      const indoor = rankings[0];

      expect(indoor.score).toBeGreaterThan(70);
    });

    it('should rank indoor sightseeing lower in perfect weather', () => {
      const rainForecast = createMockForecast({
        precipitationSum: 20,
        weatherCode: 63,
      });

      const sunnyForecast = createMockForecast({
        precipitationSum: 0,
        weatherCode: 0,
        temperatureMax: 22,
        temperatureMin: 15,
      });

      const rainRankings = activityRankingService.rankActivities(rainForecast, [ActivityType.INDOOR_SIGHTSEEING]);
      const sunnyRankings = activityRankingService.rankActivities(sunnyForecast, [ActivityType.INDOOR_SIGHTSEEING]);

      expect(rainRankings[0].score).toBeGreaterThan(sunnyRankings[0].score);
    });

    it('should always have reasonable score (always viable)', () => {
      const forecast = createMockForecast();
      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.INDOOR_SIGHTSEEING]);
      const indoor = rankings[0];

      expect(indoor.score).toBeGreaterThan(40);
    });
  });

  describe('Outdoor Sightseeing evaluation', () => {
    it('should rank outdoor sightseeing highly in perfect weather', () => {
      const forecast = createMockForecast({
        temperatureMax: 22,
        temperatureMin: 15,
        weatherCode: 1, // Mainly clear
        precipitationSum: 0,
        windSpeedMax: 10,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.OUTDOOR_SIGHTSEEING]);
      const outdoor = rankings[0];

      expect(outdoor.score).toBeGreaterThan(80);
      expect(outdoor.suitability).toBe(SuitabilityLevel.EXCELLENT);
    });

    it('should penalize outdoor sightseeing for heavy rain', () => {
      const forecast = createMockForecast({
        precipitationSum: 25,
        weatherCode: 65, // Heavy rain
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.OUTDOOR_SIGHTSEEING]);
      const outdoor = rankings[0];

      expect(outdoor.score).toBeLessThan(40);
    });

    it('should penalize outdoor sightseeing for extreme temperatures', () => {
      const coldForecast = createMockForecast({
        temperatureMax: -5,
        temperatureMin: -15,
      });

      const hotForecast = createMockForecast({
        temperatureMax: 42,
        temperatureMin: 35,
      });

      const coldRankings = activityRankingService.rankActivities(coldForecast, [ActivityType.OUTDOOR_SIGHTSEEING]);
      const hotRankings = activityRankingService.rankActivities(hotForecast, [ActivityType.OUTDOOR_SIGHTSEEING]);

      expect(coldRankings[0].score).toBeLessThan(50);
      expect(hotRankings[0].score).toBeLessThan(50);
    });
  });

  describe('Suitability levels', () => {
    it('should assign EXCELLENT for scores >= 80', () => {
      const forecast = createMockForecast({
        temperatureMax: 22,
        temperatureMin: 15,
        weatherCode: 0,
        precipitationSum: 0,
        windSpeedMax: 10,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.OUTDOOR_SIGHTSEEING]);
      const outdoor = rankings[0];

      expect(outdoor.score).toBeGreaterThanOrEqual(80);
      expect(outdoor.suitability).toBe(SuitabilityLevel.EXCELLENT);
    });

    it('should assign NOT_RECOMMENDED for very low scores', () => {
      const forecast = createMockForecast({
        temperatureMax: 40,
        temperatureMin: 35,
        weatherCode: 95, // Thunderstorm
        precipitationSum: 50,
        windSpeedMax: 60,
      });

      const rankings = activityRankingService.rankActivities(forecast, [ActivityType.OUTDOOR_SIGHTSEEING]);
      const outdoor = rankings[0];

      expect(outdoor.suitability).toBe(SuitabilityLevel.NOT_RECOMMENDED);
    });
  });
});

// Custom Jest matcher
expect.extend({
  toBeOneOf(received, expected) {
    const pass = expected.includes(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be one of ${expected}`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be one of ${expected}`,
        pass: false,
      };
    }
  },
});

