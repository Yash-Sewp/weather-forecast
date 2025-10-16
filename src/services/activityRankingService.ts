import {
  ActivityRecommendation,
  ActivityType,
  SuitabilityLevel,
  DailyForecast,
} from '../types';

/**
 * Service for ranking activities based on weather conditions
 * Implements domain-specific logic for activity recommendations
 */
export class ActivityRankingService {
  /**
   * Rank all activities for given weather conditions
   */
  rankActivities(
    forecast: DailyForecast,
    requestedActivities?: ActivityType[]
  ): ActivityRecommendation[] {
    const allActivities = requestedActivities || [
      ActivityType.SKIING,
      ActivityType.SURFING,
      ActivityType.INDOOR_SIGHTSEEING,
      ActivityType.OUTDOOR_SIGHTSEEING,
    ];

    const recommendations = allActivities.map((activity) =>
      this.evaluateActivity(activity, forecast)
    );

    // Sort by score (highest first)
    return recommendations.sort((a, b) => b.score - a.score);
  }

  /**
   * Evaluate a single activity based on weather conditions
   */
  private evaluateActivity(
    activity: ActivityType,
    forecast: DailyForecast
  ): ActivityRecommendation {
    let score = 0;
    let reasoning = '';

    switch (activity) {
      case ActivityType.SKIING:
        ({ score, reasoning } = this.evaluateSkiing(forecast));
        break;
      case ActivityType.SURFING:
        ({ score, reasoning } = this.evaluateSurfing(forecast));
        break;
      case ActivityType.INDOOR_SIGHTSEEING:
        ({ score, reasoning } = this.evaluateIndoorSightseeing(forecast));
        break;
      case ActivityType.OUTDOOR_SIGHTSEEING:
        ({ score, reasoning } = this.evaluateOutdoorSightseeing(forecast));
        break;
    }

    return {
      activity,
      score,
      reasoning,
      suitability: this.getSuitabilityLevel(score),
    };
  }

  /**
   * Evaluate skiing conditions
   * Factors: Cold temperature, snow conditions, wind speed
   */
  private evaluateSkiing(forecast: DailyForecast): { score: number; reasoning: string } {
    let score = 50; // Base score
    const reasons: string[] = [];

    // Temperature: Best between -15°C and 0°C
    const avgTemp = (forecast.temperatureMax + forecast.temperatureMin) / 2;
    if (avgTemp >= -15 && avgTemp <= 0) {
      score += 30;
      reasons.push('ideal temperature for skiing');
    } else if (avgTemp < -15) {
      score += 10;
      reasons.push('very cold conditions');
    } else if (avgTemp > 0) {
      score -= 30;
      reasons.push('temperature too warm for optimal skiing');
    }

    // Snow conditions (weather codes 71-77, 85-86)
    const isSnowing = [71, 73, 75, 77, 85, 86].includes(forecast.weatherCode);
    if (isSnowing) {
      score += 20;
      reasons.push('fresh snow expected');
    }

    // Wind speed: Lower is better
    if (forecast.windSpeedMax < 20) {
      score += 10;
      reasons.push('low wind speeds');
    } else if (forecast.windSpeedMax > 40) {
      score -= 20;
      reasons.push('high winds may affect ski lifts');
    }

    // Clear visibility is better
    const isClearish = [0, 1, 2].includes(forecast.weatherCode);
    if (isClearish) {
      score += 10;
      reasons.push('good visibility');
    }

    const reasoning = reasons.length > 0 ? reasons.join(', ') : 'conditions assessed';
    return { score: Math.max(0, Math.min(100, score)), reasoning };
  }

  /**
   * Evaluate surfing conditions
   * Factors: Moderate temperature, wind for waves, minimal precipitation
   */
  private evaluateSurfing(forecast: DailyForecast): { score: number; reasoning: string } {
    let score = 50; // Base score
    const reasons: string[] = [];

    // Temperature: Best between 15°C and 30°C
    const avgTemp = (forecast.temperatureMax + forecast.temperatureMin) / 2;
    if (avgTemp >= 15 && avgTemp <= 30) {
      score += 25;
      reasons.push('comfortable water temperature');
    } else if (avgTemp < 10) {
      score -= 20;
      reasons.push('cold conditions require wetsuit');
    } else if (avgTemp > 35) {
      score -= 10;
      reasons.push('very hot conditions');
    }

    // Wind: Moderate wind creates waves (10-25 km/h ideal)
    if (forecast.windSpeedMax >= 10 && forecast.windSpeedMax <= 25) {
      score += 25;
      reasons.push('ideal wind for waves');
    } else if (forecast.windSpeedMax > 40) {
      score -= 15;
      reasons.push('dangerous wind conditions');
    } else {
      score -= 10;
      reasons.push('low wind may mean flat conditions');
    }

    // Precipitation: Light rain is okay, heavy is not
    if (forecast.precipitationSum < 5) {
      score += 15;
      reasons.push('minimal precipitation');
    } else if (forecast.precipitationSum > 20) {
      score -= 10;
      reasons.push('heavy rain expected');
    }

    // Clear weather is preferred
    const isClear = [0, 1, 2].includes(forecast.weatherCode);
    if (isClear) {
      score += 15;
      reasons.push('clear skies');
    }

    // Storms are dangerous
    const isStormy = [95, 96, 99].includes(forecast.weatherCode);
    if (isStormy) {
      score -= 40;
      reasons.push('dangerous storm conditions');
    }

    const reasoning = reasons.length > 0 ? reasons.join(', ') : 'conditions assessed';
    return { score: Math.max(0, Math.min(100, score)), reasoning };
  }

  /**
   * Evaluate indoor sightseeing conditions
   * Factors: Bad weather makes indoor activities more appealing
   */
  private evaluateIndoorSightseeing(forecast: DailyForecast): { score: number; reasoning: string } {
    let score = 60; // Base score (always a decent option)
    const reasons: string[] = [];

    // Rain/precipitation makes indoor activities more appealing
    if (forecast.precipitationSum > 10) {
      score += 20;
      reasons.push('heavy rain makes indoor activities preferable');
    } else if (forecast.precipitationSum > 2) {
      score += 10;
      reasons.push('light rain expected');
    } else {
      score -= 10;
      reasons.push('good weather may be better spent outdoors');
    }

    // Extreme temperatures favor indoor activities
    const avgTemp = (forecast.temperatureMax + forecast.temperatureMin) / 2;
    if (avgTemp < 0 || avgTemp > 35) {
      score += 15;
      reasons.push('extreme temperatures favor indoor activities');
    }

    // Poor visibility/cloudy conditions
    const isPoorWeather = forecast.weatherCode >= 45;
    if (isPoorWeather) {
      score += 10;
      reasons.push('poor weather conditions');
    }

    // High winds
    if (forecast.windSpeedMax > 30) {
      score += 10;
      reasons.push('high winds outside');
    }

    // Indoor sightseeing is weather-independent (always viable)
    reasons.push('comfortable indoor environment guaranteed');

    const reasoning = reasons.length > 0 ? reasons.join(', ') : 'suitable for indoor activities';
    return { score: Math.max(0, Math.min(100, score)), reasoning };
  }

  /**
   * Evaluate outdoor sightseeing conditions
   * Factors: Good weather, comfortable temperature, minimal precipitation
   */
  private evaluateOutdoorSightseeing(forecast: DailyForecast): { score: number; reasoning: string } {
    let score = 50; // Base score
    const reasons: string[] = [];

    // Temperature: Best between 10°C and 25°C
    const avgTemp = (forecast.temperatureMax + forecast.temperatureMin) / 2;
    if (avgTemp >= 10 && avgTemp <= 25) {
      score += 30;
      reasons.push('ideal temperature for walking');
    } else if (avgTemp < 0) {
      score -= 20;
      reasons.push('very cold conditions');
    } else if (avgTemp > 35) {
      score -= 20;
      reasons.push('very hot conditions');
    } else {
      score += 10;
      reasons.push('acceptable temperature');
    }

    // Precipitation: Should be minimal
    if (forecast.precipitationSum === 0) {
      score += 25;
      reasons.push('no rain expected');
    } else if (forecast.precipitationSum < 2) {
      score += 10;
      reasons.push('minimal rain expected');
    } else if (forecast.precipitationSum > 10) {
      score -= 30;
      reasons.push('significant rain will hinder outdoor activities');
    } else {
      score -= 10;
      reasons.push('some rain expected');
    }

    // Clear/partly cloudy is ideal
    const isClear = [0, 1, 2].includes(forecast.weatherCode);
    if (isClear) {
      score += 20;
      reasons.push('clear skies for photos and visibility');
    }

    // Wind: Moderate is okay, but strong is uncomfortable
    if (forecast.windSpeedMax < 20) {
      score += 10;
      reasons.push('calm winds');
    } else if (forecast.windSpeedMax > 35) {
      score -= 15;
      reasons.push('strong winds may be uncomfortable');
    }

    // Storms are bad
    const isStormy = [95, 96, 99].includes(forecast.weatherCode);
    if (isStormy) {
      score -= 40;
      reasons.push('dangerous storm conditions');
    }

    const reasoning = reasons.length > 0 ? reasons.join(', ') : 'conditions assessed';
    return { score: Math.max(0, Math.min(100, score)), reasoning };
  }

  /**
   * Convert numeric score to suitability level
   */
  private getSuitabilityLevel(score: number): SuitabilityLevel {
    if (score >= 80) return SuitabilityLevel.EXCELLENT;
    if (score >= 65) return SuitabilityLevel.GOOD;
    if (score >= 45) return SuitabilityLevel.MODERATE;
    if (score >= 25) return SuitabilityLevel.POOR;
    return SuitabilityLevel.NOT_RECOMMENDED;
  }
}

export const activityRankingService = new ActivityRankingService();

