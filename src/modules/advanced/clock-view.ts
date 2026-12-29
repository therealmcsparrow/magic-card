import { html, TemplateResult, nothing } from 'lit';
import type { ModuleView } from '../../contracts/lazy-module';
import { CardModule, HomeAssistant, ClockModuleConfig } from '../../types';
import { tickingText } from '../../utils/ticking-text';
import { clockDial } from './clock-dial';
import { formatClockDate, formatClockTime } from './clock-format';

/** Where the date goes, when it is not below the time. */
const DATE_PLACES: Record<string, string> = {
  above: 'flex-direction:column-reverse',
  start: 'flex-direction:row-reverse;flex-wrap:wrap;justify-content:center;column-gap:12px',
  end: 'flex-direction:row;flex-wrap:wrap;justify-content:center;column-gap:12px',
};

export class ClockView implements ModuleView {
  /**
   * The time and date tick themselves (every second with seconds, otherwise on the minute): only
   * their text changes, the card does not re-render for the clock.
   */
  renderPreview(config: CardModule, hass?: HomeAssistant): TemplateResult {
    const c = config as ClockModuleConfig;
    const every = c.show_seconds ? 1000 : 60_000;
    const place = c.show_date !== false ? DATE_PLACES[c.date_place ?? ''] : undefined;
    return html`
      <div class="mc-module mc-clock" style=${place ?? nothing}>
        ${c.clock_face === 'analogue'
          ? clockDial(c, hass)
          : html`<span class="mc-clock-time">${tickingText(() => formatClockTime(new Date(), c, hass), every)}</span>`}
        ${c.show_date !== false ? html`<span class="mc-clock-date">${tickingText(() => formatClockDate(new Date(), c.date_format, hass), 60_000)}</span>` : nothing}
      </div>
    `;
  }
}
