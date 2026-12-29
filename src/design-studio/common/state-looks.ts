import { html, nothing, type TemplateResult } from 'lit';
import { LAYER_STATES_MAX, LAYER_STATE_MAX_CHARS, LOOK_MODES, LOOKS_MAX, type LookCondition, type LookRule } from '../../contracts/parts';
import { field } from '../../ui-kit/templates/field';
import { shownValue } from '../../ui-kit/templates/shown-value';
import { t } from '../i18n';
import type { Bag } from '../plugin';
import { numberField } from './fields';
import { selectField } from './layer-panel';

// The rules of "Looks per state": the list and the condition of the one that is edited.

export type Rule = LookRule<Bag>;

export interface RulesIo {
  rules: Rule[];
  /** The rule that is edited and shown on the preview. */
  open: number | undefined;
  choose(index: number | undefined): void;
  write(rules: Rule[]): void;
  /** A new rule, with a look that changes nothing yet. */
  blank(): Rule;
  own(write: () => void): void;
  focus(selector: string): void;
  say(text: string): void;
}

const MODE_LABELS: Record<LookCondition['mode'], () => string> = {
  on: () => t('design-studio.look.when-on'),
  off: () => t('design-studio.look.when-off'),
  above: () => t('design-studio.look.when-above'),
  below: () => t('design-studio.look.when-below'),
  between: () => t('design-studio.look.when-between'),
  state: () => t('design-studio.look.when-state'),
};

/** The rule in words. */
export function ruleName({ mode, value, to, states }: LookCondition): string {
  if (mode === 'above') return t('design-studio.look.rule-above', { value: String(value) });
  if (mode === 'below') return t('design-studio.look.rule-below', { value: String(value) });
  if (mode === 'between') return t('design-studio.look.rule-between', { value: String(value), to: String(to) });
  return mode === 'state' ? t('design-studio.look.rule-state', { states: (states ?? []).join(', ') }) : MODE_LABELS[mode]();
}

/** The condition after its kind changed, with the values that kind needs. */
function withMode(from: LookCondition, mode: LookCondition['mode']): LookCondition {
  const value = from.value ?? 50;
  if (mode === 'above' || mode === 'below') return { mode, value };
  if (mode === 'between') return { mode, value, to: from.to ?? Math.max(value, 100) };
  return mode === 'state' ? { mode, states: from.states ?? ['on'] } : { mode };
}

const tool = (act: string, label: string, icon: string, off: boolean, click: () => void): TemplateResult =>
  html`<button type="button" class="icon-btn sm" data-act=${act} aria-label=${label} title=${label} aria-disabled=${off ? 'true' : nothing} @click=${() => !off && click()}>
    <ha-icon icon=${icon}></ha-icon>
  </button>`;

export function rulesList(io: RulesIo): TemplateResult {
  const { rules } = io;
  const move = (i: number, by: number): void => {
    const next = [...rules];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    io.own(() => io.write(next));
    if (io.open === i) io.choose(i + by);
    else if (io.open === i + by) io.choose(i);
    io.focus(`[data-rule="${i + by}"] [data-act="${by < 0 ? 'rule-up' : 'rule-down'}"]`);
  };
  const remove = (i: number): void => {
    io.own(() => io.write(rules.filter((_, j) => j !== i)));
    if (io.open !== undefined) io.choose(io.open === i ? undefined : io.open > i ? io.open - 1 : io.open);
    io.say(t('design-studio.look.rule-deleted'));
    io.focus(rules.length > 1 ? `[data-rule="${Math.min(i, rules.length - 2)}"] [data-act="rule-select"]` : '[data-role="add-rule"]');
  };
  const add = (): void => {
    io.own(() => io.write([...rules, io.blank()]));
    io.choose(rules.length);
    io.say(t('design-studio.look.rule-added'));
    io.focus(`#pp-rule-mode`);
  };
  const full = rules.length >= LOOKS_MAX;
  return html`<p class="help">${t('design-studio.look.looks-help')}</p>
    <ul>
      ${rules.map((r, i) => {
        const name = ruleName(r.if);
        return html`<li class="pp-row" data-rule=${i}>
          <button type="button" class="pp-name" data-act="rule-select" aria-pressed=${String(io.open === i)} @click=${() => io.choose(io.open === i ? undefined : i)}>
            <span>${t('design-studio.look.rule-n', { n: i + 1, name })}</span>
          </button>
          ${tool('rule-up', t('design-studio.parts.up', { name }), 'mdi:arrow-up', i === 0, () => move(i, -1))}
          ${tool('rule-down', t('design-studio.parts.down', { name }), 'mdi:arrow-down', i === rules.length - 1, () => move(i, 1))}
          ${tool('rule-delete', t('design-studio.parts.delete', { name }), 'mdi:delete-outline', false, () => remove(i))}
        </li>`;
      })}
    </ul>
    <button type="button" class="btn btn-secondary btn-sm pp-remove" data-role="add-rule" aria-disabled=${full ? 'true' : nothing} @click=${() => !full && add()}>${t('design-studio.look.add-rule')}</button>`;
}

export function conditionFields(condition: LookCondition, write: (c: LookCondition) => void): TemplateResult {
  const { mode, value, to, states } = condition;
  const number = (key: 'value' | 'to', label: string): TemplateResult =>
    numberField({ id: `pp-rule-${key}`, label, min: -1e9, max: 1e9, step: 0.1, value: condition[key], required: true, write: (v) => write({ ...condition, [key]: v }) });
  return html`${selectField({ id: 'pp-rule-mode', label: t('design-studio.look.when'), value: mode, options: LOOK_MODES.map((m) => [m, MODE_LABELS[m]()] as const), write: (v) => write(withMode(condition, v as LookCondition['mode'])) })}
    ${mode === 'above' || mode === 'below' ? number('value', t('design-studio.effects.value')) : nothing}
    ${mode === 'between'
      ? html`<div class="two">${number('value', t('design-studio.look.from'))} ${number('to', t('design-studio.look.to'))}</div>
          ${value! > to! ? html`<p class="pp-refusal" role="alert" data-role="between-wrong">${t('design-studio.look.between-wrong')}</p>` : nothing}`
      : nothing}
    ${mode === 'state'
      ? field({
          id: 'pp-rule-states',
          label: t('design-studio.parts.when-states'),
          help: t('design-studio.parts.when-states-help', { max: LAYER_STATES_MAX }),
          control: html`<input
            id="pp-rule-states"
            class="input"
            type="text"
            autocomplete="off"
            maxlength=${LAYER_STATES_MAX * (LAYER_STATE_MAX_CHARS + 2)}
            aria-describedby="pp-rule-states-help"
            .value=${shownValue(states?.join(', ') ?? '')}
            @change=${(e: Event) => {
              const input = e.target as HTMLInputElement;
              const list = input.value.split(',').map((s) => s.trim()).filter(Boolean);
              if (list.length) write({ ...condition, states: list });
              else input.value = states?.join(', ') ?? '';
            }}
          />`,
        })
      : nothing}`;
}
