import { describe, it, expect } from 'vitest';
import { parseTransfer, serialiseTransfer } from '../src/transfer/envelope';
import { checkFileSize, safeParse } from '../src/transfer/safe-parse';
import { sanitizeImage } from '../src/svg-image/sanitize';
import { createImageTransfer } from '../src/image-transfer/chunk';
import { imageTransferKit } from '../src/transfer/image-transfer-loader';
import { HOST_KINDS, TRANSFER_CHUNK_CEILING } from '../src/contracts/preset-transfer';
import { IMAGE_MAX_BYTES } from '../src/contracts/mcu-library-images';
import { MAX_IMAGE_IMPORT_BYTES } from '../src/contracts/image-editor';
import { createShareKit } from '../src/share-kit/chunk';
import { shareKitHelpers } from '../src/transfer/share-kit-loader';
const kit = createShareKit(shareKitHelpers);

const images = createImageTransfer({ sanitizeImage } as never, imageTransferKit);
const SVG = '<svg viewBox="0 0 100 50"><path id="roof" data-name="Roof" d="M0 0H10V10Z" fill="var(--mc-image-main)"/><circle id="lamp" cx="5" cy="5" r="2" fill="#ff0"/></svg>';
const env = (items: unknown[], kind = 'image') => JSON.stringify({ magic_card_export: '1.0', kind, items });
const item = (data: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ id: 'house', name: 'House', data: { svg: SVG, view_box: '0 0 100 50', ...data }, ...extra });
const read = (text: string, opts: Record<string, unknown> = {}) => parseTransfer(text, { kit, accept: ['image'], images, ...opts } as never);
const ok = (r: ReturnType<typeof read>) => {
  if (!r.ok) throw new Error(r.message);
  return r;
};

describe('image kind: contract constants', () => {
  it('mcu-panel accepts images, other hosts do not', () => {
    expect(HOST_KINDS['mcu-panel']).toContain('image');
    expect(HOST_KINDS['svg-editor']).not.toContain('image');
    expect(TRANSFER_CHUNK_CEILING).toBe(122880);
  });
});

describe('image kind: reading', () => {
  it('round trips an image with keywords, author, description and bindings', () => {
    const bindings = [{ target: 'lamp', entity: 'light.kitchen', set: 'fill', rules: [{ state: 'on', value: 'accent' }, { above: 5, value: '#00ff00' }], default: '#888888' }];
    const items = [item({ bindings }, { author: 'Alex', description: 'A house', keywords: ['home', 'roof'] })];
    const out = ok(read(env(items)));
    expect(out.kind).toBe('image');
    expect(out.notes).toEqual([]);
    const again = ok(read(serialiseTransfer('image', out.items as never, 'json')));
    expect(again.items).toEqual(out.items);
    expect(out.items[0]).toMatchObject({ id: 'house', name: 'House', author: 'Alex', description: 'A house', keywords: ['home', 'roof'] });
    expect((out.items[0].data as { bindings: unknown[] }).bindings).toEqual(bindings);
  });

  it('takes the view box from the sanitised drawing, not from the file', () => {
    const out = ok(read(env([item({ view_box: '0 0 1 1' })])));
    expect((out.items[0].data as { view_box: string }).view_box).toBe('0 0 100 50');
  });

  it('strips hostile markup and lists what was removed', () => {
    const bad = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="alert(1)"><script>alert(1)</script><path id="p" d="M0 0L5 5L5 0Z" onclick="x" fill="#f00" stroke="url(http://evil/x)"/><foreignObject/></svg>';
    const out = ok(read(env([item({ svg: bad })])));
    const svg = (out.items[0].data as { svg: string }).svg;
    for (const w of ['script', 'onload', 'onclick', 'http://evil', 'foreignobject']) expect(svg.toLowerCase()).not.toContain(w);
    const removed = out.notes.filter((n) => n.code === 'svg_removed');
    expect(removed.length).toBeGreaterThanOrEqual(3);
    expect(removed.every((n) => n.item === 0 && n.path === 'data.svg')).toBe(true);
    expect(removed.map((n) => n.message).join(' ')).toMatch(/script/);
    expect(removed.map((n) => n.message).join(' ')).toMatch(/onclick/);
  });

  it('refuses an item whose markup is unsafe to read at all, and lists it', () => {
    const doctype = '<!DOCTYPE svg [<!ENTITY a "b">]><svg viewBox="0 0 10 10"><path d="M0 0L5 5"/></svg>';
    const out = read(env([item({ svg: doctype }), { ...item({}), id: 'ok', name: 'Fine' }]));
    const r = ok(out);
    expect(r.items.map((i) => i.id)).toEqual(['ok']);
    expect(r.notes.some((n) => n.code === 'invalid_item' && n.item === 0)).toBe(true);
    expect(read(env([item({ svg: doctype })])).ok).toBe(false);
  });

  it('refuses an item over the image size limit', () => {
    const big = `<svg viewBox="0 0 10 10"><text>${'x'.repeat(IMAGE_MAX_BYTES)}</text></svg>`;
    const out = read(env([item({ svg: big })]));
    expect(out.ok).toBe(false);
  });

  it('keeps valid bindings and drops each bad one with a note', () => {
    const good = { target: 'lamp', entity: 'light.kitchen', set: 'fill', rules: [{ state: 'on', value: 'accent' }] };
    const bindings = [
      good,
      { ...good, rules: [{ state: 'off', value: '#000' }] },
      { ...good, target: 'nowhere' },
      { ...good, set: 'width' },
      { ...good, set: 'opacity', rules: [{ state: 'on', value: 150 }] },
      { ...good, set: 'visible', rules: [{ state: 'on', value: 'yes' }] },
      { ...good, set: 'stroke', entity: 'Light Kitchen' },
      { ...good, set: 'stroke', rules: [{ value: '#fff' }] },
      { ...good, set: 'stroke', rules: Array.from({ length: 17 }, () => ({ state: 'on', value: '#fff' })) },
      'nope',
      { ...good, set: 'opacity', rules: [{ above: 10, value: 50 }], default: 20 },
    ];
    const out = ok(read(env([item({ bindings })])));
    const kept = (out.items[0].data as { bindings: { set: string }[] }).bindings;
    expect(kept.map((b) => b.set)).toEqual(['fill', 'opacity']);
    expect(out.notes.filter((n) => n.code === 'dropped_value' && /^data\.bindings\[\d+\]/.test(n.path)).length).toBe(9);
  });

  it('keeps at most MAX_IMAGE_BINDINGS and says so', () => {
    const ids = Array.from({ length: 70 }, (_, i) => `p${i}`);
    const svg = `<svg viewBox="0 0 10 10">${ids.map((id) => `<path id="${id}" d="M0 0L5 5"/>`).join('')}</svg>`;
    const bindings = ids.map((target) => ({ target, entity: 'light.a', set: 'fill', rules: [{ state: 'on', value: 'main' }] }));
    const out = ok(read(env([item({ svg, bindings })])));
    expect((out.items[0].data as { bindings: unknown[] }).bindings).toHaveLength(64);
    expect(out.notes.some((n) => n.code === 'over_cap')).toBe(true);
  });

  it('reads a hostile 8 MB list of invalid connections in linear time with few notes', () => {
    const junk = Array.from({ length: 430_000 }, () => 'not a connection');
    const text = env([item({ bindings: junk })]);
    expect(text.length).toBeGreaterThan(7_000_000);
    expect(text.length).toBeLessThan(MAX_IMAGE_IMPORT_BYTES);
    const t0 = Date.now();
    const out = ok(read(text));
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(out.notes.length).toBeLessThanOrEqual(80);
    const counted = out.notes.find((n) => n.code === 'dropped_value' && n.path === 'data.bindings');
    expect(counted?.message).toMatch(/^429.936 more/);
    expect(out.notes.some((n) => n.code === 'over_cap')).toBe(false);
    expect(out.items[0].data).not.toHaveProperty('bindings');
  });

  it('keeps a valid connection that comes after thousands of invalid ones, and says nothing false about the cap', () => {
    const svg = '<svg viewBox="0 0 10 10"><path id="late" d="M0 0L5 5"/></svg>';
    const junk = Array.from({ length: 300 }, () => 'nope');
    const good = { target: 'late', entity: 'light.a', set: 'fill', rules: [{ state: 'on', value: 'main' }] };
    const out = ok(read(env([item({ svg, bindings: [...junk, good] })])));
    expect((out.items[0].data as { bindings: unknown[] }).bindings).toHaveLength(1);
    expect(out.notes.some((n) => n.code === 'over_cap')).toBe(false);
    expect(out.notes.filter((n) => n.path === 'data.bindings')).toHaveLength(1);
    expect(out.notes.filter((n) => /^data\.bindings\[/.test(n.path))).toHaveLength(64);
  });

  it('notes the cap only when a valid 65th connection exists, even after invalid entries', () => {
    const ids = Array.from({ length: 66 }, (_, i) => `p${i}`);
    const svg = `<svg viewBox="0 0 10 10">${ids.map((id) => `<path id="${id}" d="M0 0L5 5"/>`).join('')}</svg>`;
    const mk = (target: string) => ({ target, entity: 'light.a', set: 'fill', rules: [{ state: 'on', value: 'main' }] });
    const exact = ok(read(env([item({ svg, bindings: [...ids.slice(0, 64).map(mk), 'x', 'y'] })])));
    expect((exact.items[0].data as { bindings: unknown[] }).bindings).toHaveLength(64);
    expect(exact.notes.some((n) => n.code === 'over_cap')).toBe(false);
    const over = ok(read(env([item({ svg, bindings: [...Array.from({ length: 130 }, () => 'x'), ...ids.map(mk)] })])));
    expect((over.items[0].data as { bindings: unknown[] }).bindings).toHaveLength(64);
    expect(over.notes.filter((n) => n.code === 'over_cap')).toHaveLength(1);
  });

  it('counts bindings in the size limit', () => {
    const rules = Array.from({ length: 16 }, (_, i) => ({ state: `s${i}`, value: '#ffffff' }));
    const ids = Array.from({ length: 64 }, (_, i) => `p${i}`);
    const filler = `<path d="M0 0${'L5 5'.repeat(Math.floor((IMAGE_MAX_BYTES - 12_000) / 4))}"/>`;
    const svg = `<svg viewBox="0 0 10 10">${ids.map((id) => `<path id="${id}" d="M0 0L5 5"/>`).join('')}${filler}</svg>`;
    const bindings = ids.map((target) => ({ target, entity: 'light.a', set: 'fill', rules }));
    expect(new TextEncoder().encode(svg).length).toBeLessThan(IMAGE_MAX_BYTES);
    expect(read(env([item({ svg })])).ok).toBe(true);
    expect(read(env([item({ svg, bindings })])).ok).toBe(false);
  });

  it('drops a thumb and unknown data keys', () => {
    const out = ok(read(env([item({ thumb: 'data:image/png;base64,AAAA', extra: 1 })])));
    expect(Object.keys(out.items[0].data).sort()).toEqual(['svg', 'view_box']);
    expect(out.notes.filter((n) => n.code === 'dropped_key').map((n) => n.path).sort()).toEqual(['data.extra', 'data.thumb']);
  });

  it('refuses when the image checker is not available', () => {
    const out = parseTransfer(env([item({})]), { kit, accept: ['image'] });
    expect(out.ok).toBe(false);
  });

  it('refuses an image file on a host that does not accept images, naming where to import it', () => {
    const out = parseTransfer(env([item({})]), { kit, accept: ['icon'], images });
    expect(!out.ok && out.refusal).toBe('wrong_kind');
    expect(!out.ok && out.message).toMatch(/Images/);
  });

  it('reads a plain .svg as one image where only images are accepted, and as an icon elsewhere', () => {
    const out = parseTransfer(SVG, { kit, accept: ['image'], images, fileName: 'a.svg' });
    expect(out.ok && out.kind).toBe('image');
    expect(parseTransfer(SVG, { kit, accept: ['icon'], images, fileName: 'a.svg' }).ok).toBe(true);
  });
});

describe('image kind: JSON only, large files', () => {
  const bigSvg = (bytes: number) => `<svg viewBox="0 0 10 10"><path d="M0 0L5 5"/><text>${'z'.repeat(bytes)}</text></svg>`;
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `big-${i}`, name: `Big ${i}`, data: { svg: bigSvg(200_000) } }));

  it('reads a JSON image envelope over 1 MB', () => {
    const text = env(many(6));
    expect(text.length).toBeGreaterThan(1024 * 1024);
    expect(ok(read(text)).items).toHaveLength(6);
  });

  it('refuses text over 8 MiB', () => {
    const r = safeParse(' '.repeat(MAX_IMAGE_IMPORT_BYTES + 1) + '{}');
    expect(!r.ok && r.refusal).toBe('too_large');
  });

  it('refuses a large YAML text even when it holds an image envelope', () => {
    const lines = many(6).map((i) => `  - id: ${i.id}\n    name: ${i.name}\n    data:\n      svg: '${i.data.svg}'`).join('\n');
    const yaml = `magic_card_export: '1.0'\nkind: image\nitems:\n${lines}\n`;
    expect(yaml.length).toBeGreaterThan(1024 * 1024);
    const out = read(yaml);
    expect(!out.ok && out.refusal).toBe('too_large');
  });

  it('refuses a large JSON text of any other kind', () => {
    const items = Array.from({ length: 6 }, (_, i) => ({ id: `i${i}`, name: 'I', data: { svg: bigSvg(200_000), path: '' } }));
    const out = parseTransfer(env(items, 'icon'), { kit, accept: ['icon', 'image'], images });
    expect(!out.ok && out.refusal).toBe('too_large');
  });

  it('does not take YAML for an image envelope under 1 MB either', () => {
    const yaml = `magic_card_export: '1.0'\nkind: image\nitems:\n  - id: house\n    name: House\n    data:\n      svg: '${SVG}'\n`;
    const out = read(yaml);
    expect(!out.ok && out.refusal).toBe('not_parseable');
    expect(!out.ok && out.message).toMatch(/JSON/);
  });

  it('lets a .json file through the size check up to 8 MiB and nothing else past 1 MB', () => {
    expect(checkFileSize({ size: 5e6, name: 'magic-card-images-9.json' })).toBeUndefined();
    expect(checkFileSize({ size: 5e6, name: 'x.yaml' })).toMatchObject({ ok: false, refusal: 'too_large' });
    expect(checkFileSize({ size: 5e6 })).toMatchObject({ ok: false });
    expect(checkFileSize({ size: MAX_IMAGE_IMPORT_BYTES + 1, name: 'a.json' })).toMatchObject({ ok: false, refusal: 'too_large' });
    expect(checkFileSize({ size: 1000, name: 'a.yaml' })).toBeUndefined();
  });

  it('still runs the node limit on a large JSON file', () => {
    const text = JSON.stringify({ magic_card_export: '1.0', kind: 'image', items: [{ id: 'a', name: 'A', data: { svg: bigSvg(1_100_000), bindings: Array.from({ length: 1_200_000 }, () => 0) } }] });
    const r = safeParse(text);
    expect(!r.ok && r.refusal).toBe('limits');
  });
});

describe('image kind: images that would freeze the page', () => {
  const HEAVY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><path id="a" d="M0 0L1000 1000" fill="none" stroke="#ff0000" stroke-width="900" stroke-dasharray="0.01"/></svg>`;
  it('refuses the item with the reason and keeps the others', () => {
    const out = ok(read(env([item({ svg: HEAVY }), { ...item({}), id: 'ok', name: 'Fine' }])));
    expect(out.items.map((i) => i.id)).toEqual(['ok']);
    expect(out.notes.find((n) => n.code === 'invalid_item')?.message).toMatch(/too many dashes/);
  });
  it('names masks and clip paths when they are the cause', () => {
    const uses = '<rect width="1000" height="1000" mask="url(#m)"/>'.repeat(1000);
    const out = read(env([item({ svg: `<svg viewBox="0 0 1000 1000"><mask id="m"><circle r="400"/></mask>${uses}</svg>` }), { ...item({}), id: 'ok' }]));
    expect(ok(out).notes.map((n) => n.message).join(' ')).toMatch(/masks and clip paths/);
  });
});
