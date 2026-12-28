// The black cat: a small skeleton, four gallop poses, and limbs drawn as
// tapered tubes whose outlines morph from pose to pose. Its face looks at you.
import { C, curve } from './lib.mjs';

export const CAT = { body: C.black, near: '#10070a', far: '#22090f', ear: '#7a1524', eye: C.green };

// Paws touch y = 0. The cat runs right and is about 420 units long, tail included.
const POSES = [
  { // stretched, in the air
    back: [[-84, -100], [-54, -111], [-10, -108], [34, -110], [62, -112]],
    neck: [[56, -110], [84, -124], [110, -136]],
    fore1: [[52, -100], [84, -88], [122, -88], [156, -83], [171, -78]], fore2: [[56, -104], [92, -102], [132, -106], [166, -103], [181, -97]],
    hind1: [[-70, -96], [-98, -74], [-142, -72], [-178, -54], [-190, -42]], hind2: [[-68, -98], [-90, -66], [-130, -56], [-162, -34], [-172, -21]],
    tail: [[-92, -108], [-124, -126], [-160, -132], [-194, -146], [-216, -176]],
  },
  { // front paws land
    back: [[-74, -110], [-46, -124], [-6, -118], [34, -108], [60, -102]],
    neck: [[54, -100], [84, -113], [111, -124]],
    fore1: [[52, -92], [66, -62], [74, -34], [80, -9], [94, -5]], fore2: [[56, -94], [84, -68], [106, -42], [124, -18], [138, -13]],
    hind1: [[-62, -104], [-60, -72], [-100, -60], [-128, -38], [-131, -23]], hind2: [[-60, -104], [-46, -70], [-82, -50], [-106, -25], [-104, -10]],
    tail: [[-82, -118], [-116, -140], [-150, -148], [-184, -142], [-212, -156]],
  },
  { // gathered, hind paws pass the front
    back: [[-54, -98], [-34, -122], [2, -134], [36, -124], [58, -110]],
    neck: [[52, -108], [80, -126], [105, -139]],
    fore1: [[48, -98], [46, -68], [20, -50], [-4, -36], [-15, -26]], fore2: [[52, -98], [58, -66], [36, -44], [12, -28], [1, -18]],
    hind1: [[-44, -96], [-8, -74], [-20, -40], [14, -15], [31, -9]], hind2: [[-42, -94], [0, -78], [-6, -44], [30, -25], [47, -20]],
    tail: [[-62, -104], [-98, -118], [-132, -142], [-166, -156], [-200, -146]],
  },
  { // hind paws push off
    back: [[-76, -86], [-50, -104], [-10, -117], [32, -124], [60, -124]],
    neck: [[54, -122], [80, -140], [105, -153]],
    fore1: [[52, -112], [80, -92], [82, -64], [97, -49], [109, -44]], fore2: [[56, -114], [90, -100], [100, -74], [121, -63], [134, -58]],
    hind1: [[-66, -84], [-46, -56], [-86, -32], [-77, -9], [-61, -5]], hind2: [[-64, -84], [-34, -58], [-70, -32], [-57, -9], [-41, -5]],
    tail: [[-84, -92], [-116, -100], [-148, -124], [-174, -156], [-202, -172]],
  },
];

const PARTS = [ // name, thickness along the limb, which tone
  ['fore2', [17, 11, 7, 6.5, 7.5], 'far'], ['hind2', [27, 18, 8, 6.5, 7.5], 'far'],
  ['tail', [8, 7, 7.5, 8.5, 6], 'body'], ['back', [23, 28, 24, 28, 23], 'body'], ['neck', [24, 18, 15], 'body'],
  ['hind1', [29, 20, 8.5, 7, 8], 'near'], ['fore1', [18, 12, 7.5, 7, 8], 'near'],
];

const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);

function pose(phase) {
  const i = Math.floor(phase), t = phase - i;
  const P = [i + 3, i, i + 1, i + 2].map((k) => POSES[k % 4]);
  return (part) => P[0][part].map((_, j) => [0, 1].map((k) => cr(...P.map((q) => q[part][j][k]), t)));
}

function tube(p, r) {
  const at = (i) => Math.max(0, Math.min(p.length - 1, i));
  const mid = [];
  for (let i = 0; i < p.length - 1; i++) for (const t of [0, 0.5]) {
    mid.push([...[0, 1].map((k) => cr(p[at(i - 1)][k], p[i][k], p[i + 1][k], p[at(i + 2)][k], t)), r[i] + (r[i + 1] - r[i]) * t]);
  }
  mid.push([...p.at(-1), r.at(-1)]);
  const L = [], R = [];
  mid.forEach(([x, y, w], i) => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    // Three points that round off an end: dir -1 is the start, 1 the tip.
    const cap = (dir) => [[0.72, 0.72], [1, 0], [0.72, -0.72]].map(([f, side]) => (
      [x + dir * w * (f * ux + side * uy), y + dir * w * (f * uy - side * ux)]));
    if (i === 0) L.push(...cap(-1));
    L.push([x + uy * w, y - ux * w]); R.unshift([x - uy * w, y + ux * w]);
    if (i === mid.length - 1) L.push(...cap(1));
  });
  return curve([...L, ...R], true);
}

const FACE = 'M-29 3C-31-6-29-14-26-20-27-32-26-42-23-50-16-45-9-37-5-29Q2-31 9-29C13-37 20-45 27-50 30-42 31-32 30-20 33-14 35-6 33 3 31 10 24 14 18 19 13 24 8 26 2 26-4 26-9 24-14 19-20 14-27 10-29 3Z';
const EARS = 'M-21-41C-15-36-12-32-10-27L-21-20C-23-28-22-35-21-41ZM25-41C19-36 16-32 14-27L25-20C27-28 26-35 25-41Z';
const EYE = 'M-9.5-4C-5-8.5 4-7.5 8 3 2 6.5-7 5-9.5-4Z';

function face({ body, eye, ear }, at, seconds) {
  const pos = ([x, y]) => `${(x + 6).toFixed(1)} ${(y + 1).toFixed(1)}`;
  const moving = at.length > 1;
  const move = moving ? `<animateTransform attributeName="transform" type="translate" dur="${seconds}s" repeatCount="indefinite" values="${at.map(pos).join(';')}"/>` : '';
  const blink = moving ? '<animateTransform attributeName="transform" type="scale" dur="4.7s" repeatCount="indefinite" keyTimes="0;.93;.96;.99;1" values="1 1;1 1;1 .1;1 1;1 1"/>' : '';
  const one = (x, flip) => `<g transform="translate(${x} -2)"><path transform="scale(${flip} 1)" fill="${eye}" d="${EYE}"/><ellipse cy="-.5" rx="2" ry="5.4" fill="${body}"/><circle cx="2.6" cy="-3" r="1.3" fill="#fff"/></g>`;
  return `<g transform="translate(${pos(at[0])})">${move}<path d="${FACE}" fill="${body}"/>`
    + `<g stroke="none"><path fill="${ear}" d="${EARS}"/><path fill="${ear}" d="M-1.5 11H5.5L2 15Z"/></g>`
    + `<path fill="none" stroke="${body}" stroke-width="1.3" stroke-linecap="round" d="M24 12Q38 7 50 8M24 15Q38 14 50 18M22 18Q34 20 44 27M-20 12Q-34 7-46 8M-20 15Q-34 14-46 18"/>`
    + `<g stroke="none">${blink}${one(16, -1)}${one(-12, 1)}</g></g>`;
}

const FRAMES = 12;

// tones: body, near and far limbs, rim (light on the outline), ear, eye.
export function cat({ seconds = 0.9, still = 0, id = 'cat', ...tones }) {
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => pose(((i % FRAMES) / FRAMES) * 4));
  const draw = (moving) => {
    const shown = moving ? frames : [pose(still)];
    const limbs = PARTS.map(([name, r, tone]) => {
      const d = shown.map((f) => tube(f(name), r));
      const anim = moving ? `<animate attributeName="d" dur="${seconds}s" repeatCount="indefinite" values="${d.join(';')}"/>` : '';
      return `<path fill="${tones[tone]}" d="${d[0]}">${anim}</path>`;
    }).join('');
    const key = `${id}-${moving ? 'run' : 'still'}`;
    const all = `<g id="${key}">${limbs}${face(tones, shown.map((f) => f('neck')[2]), seconds)}</g>`;
    // The outline is the same drawing, stroked, underneath.
    return tones.rim ? `<defs>${all}</defs><use href="#${key}" stroke="${tones.rim}" stroke-width="4.5" stroke-linejoin="round"/><use href="#${key}"/>` : all;
  };
  return `<g class="move">${draw(true)}</g><g class="still">${draw(false)}</g>`;
}

// The same cat, sitting on y = 0 and swaying its tail.
export function sittingCat({ seconds = 4, ...tones }) {
  const tail = (x) => `M34-10C70-2 92-18 ${82 + x}-48 ${76 + x}-64 ${84 + x}-78 ${96 + x * 1.6}-82`;
  const body = 'M-21-106C-34-80-52-54-49-18-48-4-38 0-26 0H34C46 0 51-8 49-22 46-54 33-80 23-106Z';
  const draw = (moving) => {
    const sway = moving ? `<animate attributeName="d" dur="${seconds}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".4 0 .6 1;.4 0 .6 1" values="${[-6, 10, -6].map(tail).join(';')}"/>` : '';
    const line = (color, w) => `<path fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" d="${tail(-6)}">${sway}</path>`;
    const head = face(tones, moving ? [[-4, -127], [-4, -127]] : [[-4, -127]], seconds);
    const id = `sit-${moving ? 'sway' : 'still'}`;
    return `<defs><g id="${id}"><path fill="${tones.body}" d="${body}"/>${head}</g></defs>${line(tones.rim, 17.5)}<use href="#${id}" stroke="${tones.rim}" stroke-width="4.5" stroke-linejoin="round"/>${line(tones.body, 13)}<use href="#${id}"/>`
      + `<path fill="${C.bone}" d="M-10-93Q2-87 14-93L8-78 2-64-4-78Z"/><path fill="none" stroke="${tones.ear}" stroke-width="2" stroke-linecap="round" d="M-14-3V-34M2-3V-40M18-3V-34"/>`;
  };
  return `<g class="move">${draw(true)}</g><g class="still">${draw(false)}</g>`;
}
