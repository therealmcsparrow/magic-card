import type { HassEntity } from '../types';
import { CARD_TAG } from '../utils/constants';
import { generateId } from '../utils/id-generator';
import { t } from './i18n';

/** One card the card picker offers for an entity: a short look name and its config. */
export interface CardSuggestion {
  label: string;
  config: Record<string, unknown>;
}

type Mod = Record<string, unknown>;
type Design = Record<string, unknown>;
type Config = Record<string, unknown>;

const TOGGLE = { tap_action: { action: 'toggle' } };
const MORE = { tap_action: { action: 'more-info' } };

/** Accent colours per domain and per sensor device class. */
const ACCENT: Record<string, string> = {
  light: '#ffb547',
  switch: '#4ade80',
  input_boolean: '#4ade80',
  fan: '#38bdf8',
  climate: '#ff7a3d',
  cover: '#a78bfa',
  media_player: '#c084fc',
  lock: '#f87171',
  scene: '#f472b6',
  script: '#2dd4bf',
  binary_sensor: '#fbbf24',
  input_number: '#60a5fa',
  number: '#60a5fa',
  person: '#34d399',
  camera: '#94a3b8',
  temperature: '#fb923c',
  humidity: '#38bdf8',
  power: '#facc15',
  energy: '#facc15',
  battery: '#4ade80',
  illuminance: '#fde047',
  carbon_dioxide: '#4ade80',
  pressure: '#a78bfa',
};

/** A dark card lit from the top left in the accent colour. */
const glowCard = (accent: string): Config => ({
  background: `radial-gradient(130% 120% at 0% 0%, ${accent}38 0%, #15171d 55%, #101115 100%)`,
  border_radius: '28px',
  padding: '20px',
  box_shadow: `0 18px 40px ${accent}26`,
});

/** A card in the dashboard theme's own colours. */
const themeCard: Config = { border_radius: '24px', padding: '14px' };

const TITLE_DARK = { font_size: '17px', font_weight: '700', color: '#f8fafc' };
const SUBTLE_DARK = { font_size: '13px', color: '#a1a1aa' };
const PILL_DARK = { font_size: '13px', font_weight: '700', color: '#f8fafc', padding: '4px 12px', border_radius: '999px', background_color: 'rgba(255,255,255,0.08)' };
const TITLE = { font_size: '15px', font_weight: '600', color: 'var(--primary-text-color)' };
const SUBTLE = { font_size: '13px', color: 'var(--secondary-text-color)' };
const ELLIPSIS = { white_space: 'nowrap', overflow: 'hidden', text_overflow: 'ellipsis' };
const CENTRED = { display: 'flex', align_items: 'center', justify_content: 'center' };

const text = (value: string, design: Design): Mod => ({ id: generateId('text'), type: 'text', text: value, design });
const state = (entity: string, design: Design, attribute?: string): Mod => ({
  id: generateId('text'),
  type: 'text',
  use_entity: true,
  entity,
  ...(attribute && { attribute }),
  design,
});
const nameOf = (entity: string, design: Design) => state(entity, design, 'friendly_name');
const icon = (props: Mod, design: Design): Mod => ({ id: generateId('icon'), type: 'icon', ...props, design });
const hbox = (modules: Mod[], extra: Mod = {}): Mod => ({ id: generateId('horizontal'), type: 'horizontal', gap: '8px', align: 'center', ...extra, modules });

/** The entity's own icon in its own colour, on a tinted badge. */
const badge = (entity: string, size: number, actions: Mod, radius = '50%', design: Design = {}): Mod =>
  icon(
    { entity, use_entity_icon: true, use_entity_color: true, size: `${Math.round(size / 2)}px`, actions },
    { width: `${size}px`, height: `${size}px`, ...CENTRED, border_radius: radius, background: 'color-mix(in srgb, currentColor 16%, transparent)', ...design },
  );
const HALO = { box_shadow: '0 0 28px color-mix(in srgb, currentColor 45%, transparent)' };

const row = (columns: Mod[], extra: Mod = {}): Mod => ({ id: generateId('row'), gap: '14px', ...extra, columns });
const col = (modules: Mod[], extra: Mod = {}): Mod => ({ id: generateId('col'), vertical_align: 'center', ...extra, modules });
const card = (entity: string, look: Config, rows: Mod[], extra: Config = {}): Config => ({ type: `custom:${CARD_TAG}`, entity, ...look, ...extra, rows });

const slider = (entity: string, colour: string, track: string, extra: Mod = {}): Mod => ({
  id: generateId('slider'),
  type: 'slider',
  entity,
  show_value: false,
  slider_color: colour,
  track_color: track,
  ...extra,
});

/** Icon badge, name and state on the theme's card; a tap on the badge does `actions`. */
function tile(entity: string, actions: Mod, below: Mod[] = []): Config {
  return card(entity, themeCard, [
    row([col([badge(entity, 46, actions, '14px')]), col([nameOf(entity, { ...TITLE, ...ELLIPSIS }), state(entity, SUBTLE)], { gap: '0px' })], { column_widths: ['auto', '1fr'] }),
    ...below.map((m) => row([col([m])], { padding: '12px 0 0' })),
  ]);
}

/** A big glowing icon with the name and state under it; the glow pulses while the entity is on. */
function button(entity: string, accent: string, actions: Mod): Config {
  return card(entity, { ...glowCard(accent), padding: '22px' }, [
    row([
      col(
        [
          badge(entity, 84, actions, '50%', {
            margin: '0 auto',
            background: 'color-mix(in srgb, currentColor 18%, transparent)',
            box_shadow: '0 0 34px color-mix(in srgb, currentColor 40%, transparent)',
            animations: [{ preset: 'glow-pulse', trigger: 'entity_on', duration: '3s', intensity: 35 }],
          }),
          nameOf(entity, { ...TITLE_DARK, text_align: 'center', margin: '12px 0 0', ...ELLIPSIS }),
          state(entity, { ...SUBTLE_DARK, text_align: 'center' }),
        ],
        { gap: '2px' },
      ),
    ]),
  ]);
}

/** A glowing badge, the name and a state pill, over a wide slider in the entity colour. */
function dimmer(entity: string, accent: string): Config {
  return card(entity, glowCard(accent), [
    row(
      [col([badge(entity, 54, TOGGLE, '50%', HALO)]), col([nameOf(entity, { ...TITLE_DARK, ...ELLIPSIS })]), col([state(entity, PILL_DARK)])],
      { column_widths: ['auto', '1fr', 'auto'] },
    ),
    row([col([slider(entity, 'entity', 'rgba(255,255,255,0.08)')])], { padding: '16px 0 0' }),
  ]);
}

/** The room temperature in a ring between the thermostat's limits, with the target below it. */
function thermostat(entity: string, s: HassEntity): Config {
  const accent = s.state === 'cool' ? '#38bdf8' : ACCENT.climate;
  const min = Number(s.attributes.min_temp ?? 7);
  const max = Number(s.attributes.max_temp ?? 35);
  return card(entity, glowCard(accent), [
    row(
      [col([nameOf(entity, TITLE_DARK), state(entity, { ...SUBTLE_DARK, color: accent }, 'hvac_action')], { gap: '0px' }), col([badge(entity, 40, MORE)])],
      { column_widths: ['1fr', 'auto'] },
    ),
    row([
      col([
        {
          id: generateId('vertical'),
          type: 'vertical',
          align: 'center',
          gap: '0px',
          modules: [
            state(entity, { font_size: '46px', font_weight: '300', color: '#ffffff', letter_spacing: '-1px', line_height: '1' }, 'current_temperature'),
            text(t('card-suggestions.index.inside-now'), { font_size: '12px', color: '#a1a1aa', letter_spacing: '1px', text_transform: 'uppercase' }),
          ],
          design: {
            width: '180px',
            height: '180px',
            margin: '12px auto',
            justify_content: 'center',
            shape: 'circle',
            background: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 70%)',
            ring: { mode: 'value', entity, attribute: 'current_temperature', min, max, width: 12, glow: 10, color: accent, track_color: 'rgba(255,255,255,0.07)', linecap: 'round' },
          },
        },
      ]),
    ]),
    row([
      col([
        {
          id: generateId('spinbox'),
          type: 'spinbox',
          entity,
          design: {
            color: '#ffffff',
            background_color: 'rgba(255,255,255,0.06)',
            border_radius: '999px',
            padding: '5px',
            margin: '0 auto',
            css: `--mc-spinbox-btn-color: ${accent}; --mc-spinbox-btn-size: 34px; --mc-spinbox-value-font-size: 17px; --mc-spinbox-gap: 14px;`,
          },
        },
      ]),
    ]),
  ]);
}

const mediaCall = (service: string, entity: string) => ({ tap_action: { action: 'perform-action', service: `media_player.${service}`, data: { entity_id: entity } } });
const mediaIcon = (entity: string, name: string, service: string, size = 24): Mod =>
  icon({ icon: name, size: `${size}px`, actions: mediaCall(service, entity) }, { color: '#e9d5ff', padding: '6px' });
const playButton = (entity: string, size: number): Mod =>
  icon(
    { entity, icon: 'mdi:play', icon_on: 'mdi:pause', icon_off: 'mdi:play', size: `${Math.round(size / 2)}px`, actions: mediaCall('media_play_pause', entity) },
    { color: '#2d1650', width: `${size}px`, height: `${size}px`, ...CENTRED, border_radius: '50%', background_color: '#ffffff' },
  );
const albumArt = (entity: string, size: string, radius: string, spin = false): Mod => ({
  id: generateId('image'),
  type: 'image',
  entity,
  entity_picture: true,
  aspect_ratio: '1',
  design: { width: size, border_radius: radius, ...(spin && { animations: [{ preset: 'fast-spin', duration: '14s', trigger: 'entity_on' }] }) },
});

/** A pill: the spinning album art, title and artist, next and play/pause. */
function miniPlayer(entity: string): Config {
  return card(entity, { background: 'linear-gradient(90deg, #1f1033 0%, #2d1650 100%)', border_radius: '999px', padding: '8px', box_shadow: '0 14px 30px rgba(91,33,182,0.35)' }, [
    row(
      [
        col([albumArt(entity, '56px', '50%', true)]),
        col(
          [
            state(entity, { font_size: '15px', font_weight: '800', color: '#ffffff', ...ELLIPSIS }, 'media_title'),
            state(entity, { font_size: '12px', color: '#c4b5fd', ...ELLIPSIS }, 'media_artist'),
          ],
          { gap: '0px' },
        ),
        col([hbox([mediaIcon(entity, 'mdi:skip-next', 'media_next_track'), playButton(entity, 48)], { gap: '4px' })]),
      ],
      { column_widths: ['56px', '1fr', 'auto'], gap: '12px' },
    ),
  ]);
}

/** Album art, title and artist, the transport buttons and a volume slider. */
function nowPlaying(entity: string): Config {
  return card(entity, { ...glowCard(ACCENT.media_player), padding: '18px' }, [
    row(
      [
        col([albumArt(entity, '96px', '18px')]),
        col(
          [
            nameOf(entity, { font_size: '12px', color: '#c4b5fd', text_transform: 'uppercase', letter_spacing: '1px', ...ELLIPSIS }),
            state(entity, { font_size: '18px', font_weight: '800', color: '#ffffff', line_height: '1.2' }, 'media_title'),
            state(entity, { font_size: '13px', color: '#d4d4d8' }, 'media_artist'),
          ],
          { gap: '2px' },
        ),
      ],
      { column_widths: ['96px', '1fr'] },
    ),
    row(
      [col([hbox([mediaIcon(entity, 'mdi:skip-previous', 'media_previous_track', 28), playButton(entity, 56), mediaIcon(entity, 'mdi:skip-next', 'media_next_track', 28)], { gap: '18px', justify: 'center' })])],
      { padding: '14px 0 6px' },
    ),
    row([
      col([
        hbox([icon({ icon: 'mdi:volume-high', size: '18px' }, { color: '#c4b5fd' }), slider(entity, ACCENT.media_player, 'rgba(255,255,255,0.1)', { design: { flex: '1' } })], {
          gap: '10px',
        }),
      ]),
    ]),
  ]);
}

/** A big number on the theme's card with the last 24 hours drawn behind it. */
function value(entity: string, s: HassEntity, accent: string): Config {
  const v = Number(s.state);
  const spread = Math.max(Math.abs(v) * 0.25, 2);
  return card(
    entity,
    { ...themeCard, padding: '16px 16px 44px' },
    [
      row([
        col(
          [
            hbox([icon({ entity, use_entity_icon: true, size: '18px' }, { color: accent }), nameOf(entity, { ...SUBTLE, ...ELLIPSIS })]),
            state(entity, { font_size: '34px', font_weight: '800', color: 'var(--primary-text-color)', letter_spacing: '-0.5px', line_height: '1.15' }),
          ],
          { gap: '2px' },
        ),
      ]),
    ],
    { actions: MORE, value_background: { type: 'sparkline', entity, min: Math.floor(v - spread), max: Math.ceil(v + spread), color: accent, opacity: '55%', line_width: 3 } },
  );
}

/** Name and value over a filled 24-hour graph in the accent colour. */
function graph(entity: string, accent: string): Config {
  return card(entity, glowCard(accent), [
    row(
      [
        col([nameOf(entity, { ...SUBTLE_DARK, ...ELLIPSIS }), state(entity, { font_size: '30px', font_weight: '800', color: '#ffffff', letter_spacing: '-0.5px' })], { gap: '0px' }),
        col([badge(entity, 42, MORE, '50%', { color: accent })]),
      ],
      { column_widths: ['1fr', 'auto'] },
    ),
    row([col([{ id: generateId('graphs'), type: 'graphs', entity, hours_to_show: 24, points_per_hour: 2, line_width: 3, line_color: accent, fill_color: accent, fill: true, show_points: false, show_labels: false }])], {
      padding: '8px 0 0',
    }),
  ]);
}

/** A battery that fills with the charge, the percentage and a bar that turns amber, then red. */
function battery(entity: string): Config {
  const accent = ACCENT.battery;
  return card(entity, { background: 'linear-gradient(145deg, #0f2027 0%, #203a43 55%, #2c5364 100%)', border_radius: '28px', padding: '20px', box_shadow: '0 18px 40px rgba(15,32,39,0.5)' }, [
    row(
      [
        col([
          icon(
            { entity, icon: 'mdi:battery', size: '80px', icon_fx: { fill: { color: accent, empty_color: '16%', wave: true } }, actions: MORE },
            { color: accent, filter: 'drop-shadow(0 0 16px rgba(74,222,128,0.35))' },
          ),
        ]),
        col(
          [
            nameOf(entity, { font_size: '14px', color: '#9ec5d3', font_weight: '600', ...ELLIPSIS }),
            state(entity, { font_size: '44px', font_weight: '800', color: '#ffffff', line_height: '1.05', letter_spacing: '-1px' }),
          ],
          { gap: '2px' },
        ),
      ],
      { column_widths: ['auto', '1fr'], gap: '18px' },
    ),
    row(
      [
        col([
          {
            id: generateId('bar'),
            type: 'bar',
            entity,
            show_value: false,
            bar_height: '8px',
            bar_background: 'rgba(255,255,255,0.1)',
            severity: [
              { from: 0, color: '#f87171' },
              { from: 20, color: '#fbbf24' },
              { from: 50, color: accent },
            ],
            design: { border_radius: '999px' },
          },
        ]),
      ],
      { padding: '14px 0 0' },
    ),
  ]);
}

/** The entity's icon and state, large; the card warms up in the accent colour while it is on. */
function status(entity: string, accent: string): Config {
  return card(
    entity,
    { background: '#141821', border_radius: '28px', padding: '22px', box_shadow: '0 18px 40px rgba(0,0,0,0.4)' },
    [
      row(
        [
          col([
            icon(
              { entity, use_entity_icon: true, size: '44px', actions: MORE },
              {
                color: '#f8fafc',
                width: '84px',
                height: '84px',
                ...CENTRED,
                shape: 'squircle',
                background: 'rgba(255,255,255,0.08)',
                animations: [{ preset: 'fade-pulse', trigger: 'entity_on', duration: '3s', intensity: 25 }],
              },
            ),
          ]),
          col([nameOf(entity, { font_size: '15px', color: '#cbd5e1', font_weight: '600', ...ELLIPSIS }), state(entity, { font_size: '30px', font_weight: '800', color: '#f8fafc', line_height: '1.1' })], {
            gap: '2px',
          }),
        ],
        { column_widths: ['auto', '1fr'], gap: '20px' },
      ),
    ],
    {
      conditional_appearance: [
        {
          id: generateId('appearance'),
          name: t('card-suggestions.index.appearance-on'),
          conditions: [{ type: 'state', entity, state: 'on' }],
          overrides: { background: `radial-gradient(130% 120% at 0% 0%, ${accent}55 0%, #2a2010 60%, #1d170c 100%)` },
        },
      ],
    },
  );
}

/** The person's picture in a ring, the name and where they are. */
function person(entity: string): Config {
  const accent = ACCENT.person;
  return card(entity, glowCard(accent), [
    row(
      [
        col([
          {
            id: generateId('image'),
            type: 'image',
            entity,
            entity_picture: true,
            aspect_ratio: '1',
            design: { width: '64px', border_radius: '50%', border: `3px solid ${accent}`, box_shadow: `0 0 22px ${accent}55` },
          },
        ]),
        col([nameOf(entity, { ...TITLE_DARK, ...ELLIPSIS }), hbox([state(entity, { ...PILL_DARK, color: accent })])], { gap: '6px' }),
      ],
      { column_widths: ['auto', '1fr'], gap: '16px' },
    ),
  ]);
}

/** A camera snapshot edge to edge, with the name under it. */
function camera(entity: string): Config {
  return card(entity, { border_radius: '24px', padding: '0px', overflow: 'hidden' }, [
    row([col([{ id: generateId('camera'), type: 'camera', entity, camera_view: 'snapshot', refresh_interval: 10, aspect_ratio: '16:9' }])], { gap: '0px' }),
    row([col([badge(entity, 34, MORE)]), col([nameOf(entity, { ...TITLE, ...ELLIPSIS })])], { column_widths: ['auto', '1fr'], padding: '10px 14px', gap: '10px' }),
  ]);
}

const run = (domain: string, entity: string) => ({ tap_action: { action: 'perform-action', service: `${domain}.turn_on`, data: { entity_id: entity } } });

/**
 * The card picker's suggestions for `entityId`, the best fit first; [] for entities Magic Card has
 * no card for (unknown domains).
 */
export function suggestCards(states: Record<string, HassEntity>, entityId: string): CardSuggestion[] {
  const s = states[entityId];
  if (!s) return [];
  const domain = entityId.split('.')[0];
  const dc = String(s.attributes.device_class ?? '');
  const accent = ACCENT[dc] ?? ACCENT[domain] ?? '#60a5fa';
  const tileLabel = t('card-suggestions.index.tile');
  const buttonLabel = t('card-suggestions.index.button');
  const out: [string, Config][] = [];
  switch (domain) {
    case 'light': {
      const modes = (s.attributes.supported_color_modes as string[] | undefined) ?? [];
      if (modes.some((m) => m !== 'onoff')) out.push([t('card-suggestions.index.dimmer'), dimmer(entityId, accent)]);
      out.push([buttonLabel, button(entityId, accent, TOGGLE)], [tileLabel, tile(entityId, TOGGLE)]);
      break;
    }
    case 'fan':
      if (s.attributes.percentage !== undefined) out.push([t('card-suggestions.index.speed'), dimmer(entityId, accent)]);
      out.push([buttonLabel, button(entityId, accent, TOGGLE)], [tileLabel, tile(entityId, TOGGLE)]);
      break;
    case 'switch':
    case 'input_boolean':
    case 'lock':
      out.push([buttonLabel, button(entityId, accent, TOGGLE)], [tileLabel, tile(entityId, TOGGLE)]);
      break;
    case 'scene':
    case 'script':
      out.push([buttonLabel, button(entityId, accent, run(domain, entityId))]);
      break;
    case 'climate':
      out.push([t('card-suggestions.index.thermostat'), thermostat(entityId, s)], [tileLabel, tile(entityId, MORE, [{ id: generateId('spinbox'), type: 'spinbox', entity: entityId }])]);
      break;
    case 'cover':
      out.push([tileLabel, tile(entityId, TOGGLE, s.attributes.current_position === undefined ? [] : [slider(entityId, accent, `${accent}22`)])], [buttonLabel, button(entityId, accent, TOGGLE)]);
      break;
    case 'media_player':
      out.push([t('card-suggestions.index.now-playing'), nowPlaying(entityId)], [t('card-suggestions.index.mini-player'), miniPlayer(entityId)]);
      break;
    case 'input_number':
    case 'number':
      out.push([t('card-suggestions.index.slider'), tile(entityId, MORE, [slider(entityId, accent, `${accent}22`)])]);
      break;
    case 'sensor':
      if (s.state === '' || Number.isNaN(Number(s.state))) {
        out.push([tileLabel, tile(entityId, MORE)]);
        break;
      }
      if (dc === 'battery') out.push([t('card-suggestions.index.battery'), battery(entityId)]);
      out.push([t('card-suggestions.index.value'), value(entityId, s, accent)], [t('card-suggestions.index.graph'), graph(entityId, accent)]);
      break;
    case 'binary_sensor':
      out.push([t('card-suggestions.index.status'), status(entityId, accent)], [tileLabel, tile(entityId, MORE)]);
      break;
    case 'person':
    case 'device_tracker':
      out.push([t('card-suggestions.index.person'), person(entityId)]);
      break;
    case 'camera':
      out.push([t('card-suggestions.index.camera'), camera(entityId)]);
      break;
  }
  return out.map(([label, config]) => ({ label, config }));
}
