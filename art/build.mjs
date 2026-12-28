// Draws the fixed artwork into assets/. Run: node art/build.mjs
import { C, curve, fit, hills, icon, icons, measure, n, random, save, svg, text } from './lib.mjs';
import { cat, CAT, sittingCat } from './cat.mjs';

const out = (name) => new URL(`../assets/${name}.svg`, import.meta.url).pathname;
const scroll = (id, s) => `.${id}{animation:${id} ${s}s linear infinite}@keyframes ${id}{to{transform:translateX(-1000px)}}`;

function grass(width, base, count, seed, bottom) {
  const r = random(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const x = r() * (width - 30) + 10, h = 8 + r() * 26, lean = 6 + r() * 14, w = 2 + r() * 2.5;
    for (const o of [0, width]) d += `M${n(x + o - w)} ${bottom}L${n(x + o - w)} ${base + 4}Q${n(x + o)} ${n(base - h / 2)} ${n(x + o - lean)} ${n(base - h)}Q${n(x + o + w)} ${n(base - h / 2)} ${n(x + o + w)} ${base + 4}V${bottom}Z`;
  }
  return d;
}

function hero() {
  const W = 1000, H = 462, mx = 735, my = 226, r = random(7);
  const stars = Array.from({ length: 40 }, (_, i) => `<circle cx="${n(i % 2 ? 490 + r() * 510 : r() * W)}" cy="${n(i % 2 ? r() * 330 : r() * 58)}" r="${n(0.8 + r() * 1.3)}" opacity="${n(0.3 + r() * 0.6)}"/>`).join('');
  const embers = Array.from({ length: 16 }, (_, i) => `<circle class="e" cx="${n(200 + r() * 850)}" cy="${n(380 + r() * 40)}" r="${n(1.6 + r() * 2.4)}" style="animation-delay:-${n(r() * 9)}s;animation-duration:${n(6 + r() * 5)}s" ${i % 3 ? '' : `fill="${C.bone}"`}/>`).join('');
  const [first] = fit('MATHIEU', 52, 158, 408, { fill: C.bone });
  const [last] = fit('LIÈVRE', 46, 332, 424, { fill: C.red });
  const body = `<rect width="${W}" height="${H}" fill="url(#sky)"/><g fill="${C.bone}">${stars}</g>
<circle cx="${mx}" cy="${my}" r="246" fill="${C.red}" opacity=".07"/><circle cx="${mx}" cy="${my}" r="224" fill="${C.red}" opacity=".1"/>
<circle cx="${mx}" cy="${my}" r="200" fill="url(#moon)"/>
<g clip-path="url(#disc)" fill="#8d0a19" opacity=".34"><path d="${curve([[600, 120], [660, 92], [720, 118], [700, 165], [640, 178], [604, 158]], true)}"/><path d="${curve([[790, 80], [850, 96], [880, 150], [838, 168], [800, 132]], true)}"/><circle cx="752" cy="66" r="13"/><circle cx="575" cy="238" r="20"/><circle cx="902" cy="222" r="16"/></g>
<path class="a" fill="${C.dried}" d="${hills(W, 372, [[1, 16, 1], [3, 13, 2], [5, 6, 0]], H)}"/>
<path class="b" fill="${C.ember}" d="${hills(W, 402, [[2, 10, 0], [3, 8, 4], [7, 3, 1]], H)}"/>
<g fill="${C.red}">${embers}</g>
<g transform="translate(${mx + 14} 424) scale(1.04)">${cat({ ...CAT, rim: '#ff8071' })}</g>
<g class="c" fill="${C.black}"><path d="${hills(W, 428, [[2, 3, 0], [5, 2, 1]], H)}"/><path d="${grass(W, 430, 90, 3, H)}"/></g>
${first}${last}${text('Full-stack developer, tech enthusiast', 52, 384, 31, { fill: C.bone })}`;
  save(out('hero'), svg(W, H, 'Mathieu Lièvre, full-stack developer and tech enthusiast. A black cat with green eyes runs past a red moon.', body, {
    css: scroll('a', 70) + scroll('b', 24) + scroll('c', 4.2) + '.e{animation:e 8s linear infinite}@keyframes e{0%{transform:none;opacity:0}15%{opacity:1}100%{transform:translate(-260px,-230px);opacity:0}}',
    defs: `<linearGradient id="sky" x2="0" y2="1"><stop stop-color="${C.black}"/><stop offset=".85" stop-color="#4a0812"/></linearGradient><linearGradient id="moon" x2="0" y2="1"><stop stop-color="#ff3b3f"/><stop offset="1" stop-color="#c01024"/></linearGradient><clipPath id="disc"><circle cx="${mx}" cy="${my}" r="200"/></clipPath>`,
  }));
}

function links() {
  for (const [key, label, bg, fg] of [['linkedin', 'LinkedIn', C.red, C.black], ['npm', 'npm', C.blood, C.bone], ['spotify', 'Spotify', C.dried, C.bone]]) {
    const w = 320, h = 88, tw = measure(label, 46, 'd'), x = (w - tw - 54) / 2;
    save(out(`link-${key}`), svg(w, h, label, `<path fill="${bg}" d="M24 0H${w}L${w - 24} ${h}H0Z"/>${icon(key, x, 25, 38, fg)}${text(label, x + 54, 60, 46, { font: 'd', fill: fg })}`, { radius: 0 }));
  }
}

// What grows out of what. Each skill sits one step to the right of its parent.
const TREE = {
  html: { css: { tailwind: {} }, js: {
    three: {}, react: { next: {}, mui: {} }, vue: { nuxt: { nuxtui: {} }, quasar: {} },
    ts: { angular: { ionic: { cordova: {} } } }, node: { nest: {}, express: {}, rest: {} },
  } },
  git: { github: { cicd: {} }, gitlab: {} },
  postgres: { neon: {} },
};
const ALSO_AFTER = [['ts', 'nest']];

function tree() {
  const W = 1000, top = 138, row = 66, tile = 46, cols = [34, 206, 396, 582, 722, 846], at = {}, links = [];
  let leaf = 0;
  const place = (key, kids, depth) => {
    const ys = Object.entries(kids).map(([k, v]) => { links.push([key, k]); return place(k, v, depth + 1); });
    const y = ys.length ? (ys[0] + ys.at(-1)) / 2 : top + leaf++ * row + tile / 2;
    at[key] = { x: cols[depth], y, depth };
    return y;
  };
  for (const [k, v] of Object.entries(TREE)) place(k, v, 0);
  const H = top + leaf * row + 14;
  const tones = [C.red, '#d5182a', '#b31425', '#92101f', '#740d1b', C.dried];
  const branch = ([a, b]) => {
    const p = at[a], q = at[b], x0 = p.x + tile / 2, x1 = q.x + 4, m = q.x - 18;
    const dy = q.y - p.y, r = Math.min(16, Math.abs(dy) / 2), s = Math.sign(dy);
    // Leave below the label, turn, and arrive level with the child.
    return dy ? `M${x0} ${n(p.y)}H${m - r}Q${m} ${n(p.y)} ${m} ${n(p.y + s * r)}V${n(q.y - s * r)}Q${m} ${n(q.y)} ${m + r} ${n(q.y)}H${x1}` : `M${x0} ${n(p.y)}H${x1}`;
  };
  let body = `<rect width="${W}" height="${H}" fill="${C.night}"/>` + text('Skill tree', 34, 92, 78, { font: 'd', fill: C.red }) + text('What I work with', 316, 92, 34);
  for (const l of links) body += `<path d="${branch(l)}" fill="none" stroke="${C.dried}" stroke-width="5"/>`;
  for (const [a, b] of ALSO_AFTER) body += `<path d="${branch([a, b])}" fill="none" stroke="${C.dried}" stroke-width="5" stroke-dasharray="3 7"/>`;
  for (const l of links) body += `<path class="g" style="animation-delay:${n(at[l[0]].depth * 0.8)}s" pathLength="100" d="${branch(l)}" fill="none" stroke="${C.red}" stroke-width="5"/>`;
  for (const [k, { x, y, depth }] of Object.entries(at)) {
    const w = measure(icons[k][0], 25);
    body += `<rect x="${n(x + tile)}" y="${n(y - 16)}" width="${n(w + 17)}" height="32" fill="${C.night}"/>`
      + `<path fill="${tones[depth]}" d="M${x + 8} ${n(y - tile / 2)}h${tile}l-8 ${tile}h-${tile}Z"/>` + icon(k, x + 13, y - 14, 28, depth < 2 ? C.black : C.bone)
      + text(icons[k][0], x + tile + 13, y + 9, 25);
  }
  // The cat waits under the tree with a fallen apple.
  const g = H - 34;
  body += `<path d="M640 ${g}H966" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/><g transform="translate(796 ${g - 2})">${sittingCat({ ...CAT, rim: C.red })}</g>`
    + `<circle cx="942" cy="${g - 24}" r="22" fill="${C.red}"/><path d="M942 ${g - 44}q2-13 12-17" fill="none" stroke="${C.bone}" stroke-width="4" stroke-linecap="round"/><path d="M929 ${g - 28}q3-9 10-11" fill="none" stroke="${C.bone}" stroke-width="3" stroke-linecap="round"/>`;
  const say = (kids, from) => Object.entries(kids).map(([k, v]) => `${icons[k][0]}${from ? ` after ${icons[from][0]}` : ''}${Object.keys(v).length ? `, ${say(v, k)}` : ''}`).join(', ');
  save(out('tree'), svg(W, H, `Skill tree: ${say(TREE)}`, body, {
    css: '.g{stroke-dasharray:28 172;stroke-dashoffset:28;animation:g 5.6s linear infinite}@keyframes g{0%{stroke-dashoffset:28}18%,100%{stroke-dashoffset:-100}}',
  }));
}

function stack() {
  const rows = [
    ['AI tools', ['claude', 'chatgpt', 'copilot', 'grok', 'mistral', 'ollama'], C.red, '#ff3d49', C.black],
    ['Services', ['stripe', 'plaid', 'r2', 'openai', 'mapbox'], '#c31426', C.red, C.bone],
    ['Tools', ['docker', 'jira', 'trello', 'windows', 'linux', 'macos'], '#8d0d1c', '#c31426', C.bone],
    ['Data, maps', ['mariadb', 'mongo', 'leaflet'], '#700b19', '#8d0d1c', C.bone],
    ['Creative', ['figma', 'ps', 'ai', 'pr', 'blender'], '#4c0913', '#700b19', C.bone],
    ['A little', ['py', 'php', 'go'], '#2a060c', '#4c0913', C.bone],
  ];
  const W = 1000, h = 116;
  const body = rows.map(([name, keys, bg, tab, fg], i) => {
    const y = i * h, step = 682 / keys.length;
    return `<rect y="${y}" width="${W}" height="${h + 1}" fill="${bg}"/><path fill="${tab}" d="M0 ${y}H${308}L${276} ${y + h}H0Z"/>`
      + text(name, 34, y + 76, 54, { font: 'd', fill: i ? C.bone : C.black })
      + keys.map((k, j) => {
        const cx = 304 + step * (j + 0.5);
        return `<g class="i" style="animation-delay:${n(j * 0.14 + i * 0.3)}s">${icon(k, cx - 22, y + 18, 44, fg)}</g>` + text(icons[k][0], cx, y + 93, 23, { fill: fg, anchor: 'middle' });
      }).join('');
  }).join('');
  const all = rows.map(([name, keys]) => `${name}: ${keys.map((k) => icons[k][0]).join(', ')}`).join('. ');
  save(out('stack'), svg(W, h * rows.length, all, body, { css: '.i{animation:i 5s ease-in-out infinite}@keyframes i{0%,12%,100%{transform:none}6%{transform:translateY(-7px)}}' }));
}

function footer() {
  const W = 1000, H = 210;
  save(out('footer'), svg(W, H, 'Let’s connect on LinkedIn',
    `<rect width="${W}" height="${H}" fill="${C.red}"/><path class="a" fill="#c31426" d="${hills(W, 118, [[1, 14, 2], [3, 10, 0]], H)}"/><path class="b" fill="#8d0d1c" d="${hills(W, 150, [[2, 7, 1], [3, 5, 3]], H)}"/>`
    + `<g transform="translate(800 178) scale(.72)">${cat({ ...CAT, rim: '#ff8071' })}</g>`
    + `<g class="c" fill="${C.black}"><path d="${hills(W, 182, [[2, 2, 0], [5, 1, 1]], H)}"/><path d="${grass(W, 183, 70, 11, H)}"/></g>`
    + text("Let's connect", 40, 92, 82, { font: 'd', fill: C.black }) + text('Find me on LinkedIn', 42, 132, 30, { fill: C.black }),
    { css: scroll('a', 60) + scroll('b', 22) + scroll('c', 4.2) }));
}

hero(); links(); tree(); stack(); footer();
