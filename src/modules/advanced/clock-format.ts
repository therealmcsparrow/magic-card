import type { ClockModuleConfig, HomeAssistant } from '../../types';
import { dateTimeFormat, localeLanguage, localeTimeZone, uses12h } from '../../utils/locale-format';

/** Date format presets; any other value is a pattern (see formatDatePattern). */
const DATE_PRESETS: Record<string, Intl.DateTimeFormatOptions> = {
  short: { weekday: 'short', month: 'short', day: 'numeric' },
  medium: { month: 'short', day: 'numeric', year: 'numeric' },
  long: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
  numeric: { year: 'numeric', month: 'numeric', day: 'numeric' },
};
export const ISO = 'iso';

/** A preset name (own keys only: 'constructor' is a pattern, not a preset). */
export const isPreset = (f: string): boolean => Object.prototype.hasOwnProperty.call(DATE_PRESETS, f);

/**
 * A formatter for the user's language with Unicode extensions (Gregorian calendar, Latin digits),
 * in the user's time zone; the plain extensions when the language tag does not take them.
 */
function gregorianFormat(hass: HomeAssistant | undefined, ext: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const timeZone = localeTimeZone(hass);
  const opts = timeZone ? { ...options, timeZone } : options;
  const lang = localeLanguage(hass) ?? new Intl.DateTimeFormat().resolvedOptions().locale;
  try {
    return new Intl.DateTimeFormat(`${lang.split('-u-')[0]}-u-${ext}`, opts);
  } catch {
    return new Intl.DateTimeFormat(`en-u-${ext}`, opts);
  }
}

/**
 * Date parts in the user's time zone. Pattern tokens are Gregorian (YYYY-MM-DD): numbers in Latin
 * digits whatever the language's own numbering system or calendar (fa: Persian digits and calendar,
 * th: Buddhist year), month and weekday names in the user's language.
 */
function dateParts(date: Date, hass: HomeAssistant | undefined) {
  const parts: Record<string, string> = {};
  const fmt = gregorianFormat(hass, 'ca-gregory-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
  for (const p of fmt.formatToParts(date)) parts[p.type] = p.value;
  const name = (opts: Intl.DateTimeFormatOptions) => gregorianFormat(hass, 'ca-gregory', opts).format(date);
  const num = (s: string | undefined) => String(Number(s) || 0);
  return {
    year: num(parts.year),
    month: num(parts.month),
    day: num(parts.day),
    weekdayLong: () => name({ weekday: 'long' }),
    weekdayShort: () => name({ weekday: 'short' }),
    monthLong: () => name({ month: 'long' }),
    monthShort: () => name({ month: 'short' }),
  };
}

/**
 * A date pattern: YYYY / YY year, MMMM / MMM month name, MM / M month number, DD / D day,
 * dddd / ddd weekday name. Text in [brackets] is kept as is.
 */
export function formatDatePattern(date: Date, pattern: string, hass?: HomeAssistant): string {
  const d = dateParts(date, hass);
  const pad = (s: string) => s.padStart(2, '0');
  return pattern.replace(PATTERN_TOKENS, (token, literal: string | undefined) => {
    if (literal !== undefined) return literal;
    switch (token) {
      case 'YYYY': return d.year;
      case 'YY': return d.year.slice(-2);
      case 'MMMM': return d.monthLong();
      case 'MMM': return d.monthShort();
      case 'MM': return pad(d.month);
      case 'M': return d.month;
      case 'dddd': return d.weekdayLong();
      case 'ddd': return d.weekdayShort();
      case 'DD': return pad(d.day);
      default: return d.day;
    }
  });
}

const PATTERN_TOKENS = /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DD|D/g;

/**
 * A stored `date_format` as the clock uses it: empty is `short`, the old `full` is `long`, a value
 * without any token or [text] (an old preset name, a typo) is `short` instead of shown literally.
 */
export function dateFormatOf(format: string | undefined): string {
  const f = (format ?? '').trim();
  if (f === 'full') return 'long';
  if (isPreset(f) || f === ISO) return f;
  return f.search(PATTERN_TOKENS) === -1 ? 'short' : f;
}

/** The clock's date line for a `date_format` (preset, `iso` or pattern; default `short`). */
export function formatClockDate(date: Date, format: string | undefined, hass?: HomeAssistant): string {
  const f = dateFormatOf(format);
  if (isPreset(f)) return dateTimeFormat(hass, DATE_PRESETS[f]).format(date);
  if (f === ISO) return formatDatePattern(date, 'YYYY-MM-DD', hass);
  return formatDatePattern(date, f, hass);
}

/** Hours, minutes and seconds of `date` in the user's time zone. */
export function clockNumbers(date: Date, hass?: HomeAssistant): { h: number; m: number; s: number } {
  const fmt = gregorianFormat(hass, 'ca-gregory-nu-latn', { hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
  const n: Record<string, number> = {};
  for (const p of fmt.formatToParts(date)) n[p.type] = Number(p.value);
  return { h: n.hour % 24, m: n.minute, s: n.second };
}

/** The hour with two digits, or without the zero in front, in the digits the formatter writes. */
function hourDigits(fmt: Intl.DateTimeFormat, date: Date, two: boolean): string {
  const { locale, numberingSystem } = fmt.resolvedOptions();
  const zero = new Intl.NumberFormat(locale, { numberingSystem } as Intl.NumberFormatOptions).format(0);
  return fmt
    .formatToParts(date)
    .map(({ type, value }) => {
      if (type !== 'hour') return value;
      const bare = value.length > 1 && value.startsWith(zero) ? value.slice(zero.length) : value;
      return two && bare.length < 2 ? zero + bare : bare;
    })
    .join('');
}

/** The clock's time: 12 / 24 hour from `format_12h`, else from the user's profile. */
export function formatClockTime(date: Date, c: Pick<ClockModuleConfig, 'format_12h' | 'show_seconds' | 'leading_zero'>, hass?: HomeAssistant): string {
  const h12 = c.format_12h ?? uses12h(hass);
  const opts: Intl.DateTimeFormatOptions = {
    hour: h12 ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: h12 ? 'h12' : 'h23',
  };
  if (c.show_seconds) opts.second = '2-digit';
  const fmt = dateTimeFormat(hass, opts);
  return c.leading_zero === undefined ? fmt.format(date) : hourDigits(fmt, date, c.leading_zero);
}
