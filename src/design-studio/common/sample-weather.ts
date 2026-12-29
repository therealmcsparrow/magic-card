import type { HomeAssistant } from '../../types';
import type { ForecastItem, ForecastType } from '../../utils/weather';
import { previewHass } from './card-preview';

// Made-up weather for the previews. The forecast is an attribute of an entity that declares no forecast feature, so
// the card reads it from there and subscribes to nothing.

export const WEATHER_ENTITY = 'weather.magic_card_design_studio';

export const CONDITIONS = ['sunny', 'partlycloudy', 'cloudy', 'rainy', 'lightning-rainy', 'snowy', 'fog', 'windy'] as const;

export interface SampleWeather {
  condition: string;
  night: boolean;
  away: boolean;
  type: ForecastType;
}

export const newSample = (): SampleWeather => ({ condition: 'partlycloudy', night: false, away: false, type: 'daily' });

type Format = (entity: unknown, state?: string) => string;

/** The condition in the words of Home Assistant, when it can say them. */
export function conditionName(real: unknown, condition: string): string {
  const format = (real as { formatEntityState?: Format } | undefined)?.formatEntityState;
  try {
    return format?.({ entity_id: WEATHER_ENTITY, state: condition, attributes: {} }) || condition;
  } catch {
    return condition;
  }
}

function forecast({ condition, night, type }: SampleWeather): ForecastItem[] {
  const hourly = type === 'hourly';
  const start = new Date();
  if (hourly) start.setMinutes(0, 0, 0);
  else start.setHours(12, 0, 0, 0);
  const others = [condition, 'sunny', 'cloudy', 'rainy', 'partlycloudy'];
  return Array.from({ length: 14 }, (_, i) => {
    const date = new Date(start);
    if (hourly) date.setHours(date.getHours() + i);
    else date.setDate(date.getDate() + i);
    return {
      datetime: date.toISOString(),
      condition: others[i % others.length],
      temperature: 21 - (i % 4),
      ...(hourly ? {} : { templow: 12 - (i % 3) }),
      precipitation: (i % 4) * 1.5,
      wind_speed: 8 + (i % 5) * 3,
      wind_bearing: (i * 45) % 360,
      ...(night ? { is_daytime: false } : {}),
    };
  });
}

export function sampleHass(real: unknown, sample: SampleWeather): HomeAssistant {
  const hass = previewHass(real, WEATHER_ENTITY, {
    state: sample.away ? 'unavailable' : sample.condition,
    attributes: { temperature: 21, temperature_unit: '°C', precipitation_unit: 'mm', wind_speed_unit: 'km/h', forecast: forecast(sample) },
  });
  const format = (real as { formatEntityState?: Format } | undefined)?.formatEntityState;
  return {
    ...hass,
    ...(format ? { formatEntityState: format } : {}),
    states: { ...hass.states, 'sun.sun': { entity_id: 'sun.sun', state: sample.night ? 'below_horizon' : 'above_horizon', attributes: {}, last_changed: '', last_updated: '' } },
  } as unknown as HomeAssistant;
}
