// Card-relative glow colours: a colour that reads the card background through a relative colour (Fixed Glow paints).

export type Rgb = [number, number, number];

/** A custom property that, when set, stands in for the card background (the editor's tiles set it). */
export const GLOW_BG_VAR = '--mc-glow-bg';

/** A #rgb / #rrggbb / rgb() colour as channels 0..255; undefined for anything else (names, var()). */
export function parseRgb(c: string | undefined): Rgb | undefined {
  const v = (c ?? '').trim().toLowerCase();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
  }
  m =
    /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*(?:[,/]\s*[\d.]+%?\s*)?\)$/.exec(
      v,
    );
  return m ? ([1, 2, 3].map((i) => Math.min(255, Math.round(Number(m![i])))) as Rgb) : undefined;
}

/**
 * How light the card is, 0 (dark) to 1 (light), from the card background's channels in a relative
 * colour: the sRGB-weighted brightness of GLOW_BG_VAR, else --ha-card-background, else
 * --card-background-color (what Home Assistant's light and dark mode set), with a narrow ramp
 * around 152 of 255 (a relative luminance of about 0.4: the brand artist's light-card line).
 */
// (r*.2126 + g*.7152 + b*.0722 - 152) / 16, written without a bare bracket (safeCssValue allows
// function brackets only)
export const LIGHTNESS = 'clamp(0, r * 0.0133 + g * 0.0447 + b * 0.0045 - 9.5, 1)';
export const BG = `var(${GLOW_BG_VAR},var(--ha-card-background,var(--card-background-color,#fff)))`;

/** A colour that is `dark` on a dark card and `light` on a light one ([r, g, b, alpha]). */
export function cardSwitch(dark: [...Rgb, number], light: [...Rgb, number]): string {
  const ch = (i: number): string => {
    const d = dark[i];
    const k = Math.round((light[i] - d) * 1000) / 1000;
    // CSS needs whitespace around + and - in math functions (else `255-245` is two numbers)
    return k ? `calc(${d} ${k < 0 ? '-' : '+'} ${Math.abs(k)} * ${LIGHTNESS})` : String(d);
  };
  return `rgb(from ${BG} ${ch(0)} ${ch(1)} ${ch(2)} / ${ch(3)})`;
}
