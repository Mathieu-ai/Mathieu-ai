// Shared drawing helpers. No dependencies: text is drawn as outlines so it
// looks the same everywhere GitHub shows the images.
import { readFileSync, writeFileSync } from 'node:fs';

const load = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const fonts = load('./glyphs.json');
export const icons = load('./icons.json');

export const C = {
  black: '#090405', night: '#17060a', ember: '#33070e', dried: '#560a16',
  blood: '#a50f20', red: '#ee1c2e', bone: '#ffe9e4', ash: '#c98f8d', green: '#3dff6e',
};

export const n = (v) => +v.toFixed(1);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const known = (font, s) => [...String(s)].filter((c) => fonts[font].g[c]);

export function measure(s, size, font = 'b') {
  const cs = known(font, s);
  return cs.reduce((w, c, i) => w + fonts[font].g[c][0] + (fonts[font].kern[c + cs[i + 1]] || 0), 0) * size / 1000;
}

export function text(s, x, y, size, { font = 'b', fill = C.bone, anchor = 'start' } = {}) {
  const w = measure(s, size, font);
  let at = 0;
  const cs = known(font, s);
  const glyphs = cs.map((c, i) => {
    const [adv, d] = fonts[font].g[c];
    const g = d ? `<path transform="translate(${at})" d="${d}"/>` : '';
    at += adv + (fonts[font].kern[c + cs[i + 1]] || 0);
    return g;
  }).join('');
  const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  return `<g fill="${fill}" transform="translate(${n(x0)} ${n(y)}) scale(${size / 1000})">${glyphs}</g>`;
}

// Display text set to an exact width; returns [markup, size].
export function fit(s, x, y, width, opts) {
  const size = width / measure(s, 1, 'd');
  return [text(s, x, y, size, { font: 'd', ...opts }), size];
}

// Skills without a logo carry a short mark instead.
export function icon(key, x, y, size, fill) {
  const [, d, mark] = icons[key];
  if (!d) return text(mark, x + size / 2, y + size * 0.86, size * (mark.length > 1 ? 0.9 : 1.15), { font: 'd', fill, anchor: 'middle' });
  return `<path fill="${fill}" transform="translate(${n(x)} ${n(y)}) scale(${n(size / 24 * 1000) / 1000})" d="${d}"/>`;
}

// Smooth path through points (Catmull-Rom as cubic Beziers), never below `floor`.
export function curve(p, closed = false, floor = Infinity) {
  const cy = (y) => n(Math.min(y, floor));
  const at = (i) => closed ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))];
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${cy(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${cy(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A hill line that repeats every `width`, drawn twice so it can scroll forever.
export function hills(width, base, waves, bottom) {
  const p = [];
  for (let x = 0; x <= width * 2; x += 20) {
    p.push([x, base + waves.reduce((s, [k, amp, ph]) => s + amp * Math.sin((x / width) * k * 2 * Math.PI + ph), 0)]);
  }
  return `${curve(p)}V${bottom}H0Z`;
}

export function svg(w, h, title, body, { css = '', radius = 18, defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>`
    + `<style>.still{display:none}${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}.move{display:none}.still{display:inline}}</style>`
    + `<defs><clipPath id="frame"><rect width="${w}" height="${h}" rx="${radius}"/></clipPath>${defs}</defs>`
    + `<g clip-path="url(#frame)">${body}</g></svg>\n`;
}

export const save = (file, s) => { writeFileSync(file, s); console.log(file, `${(s.length / 1024).toFixed(1)} KB`); };
