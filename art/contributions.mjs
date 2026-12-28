// Draws the contribution poster from live GitHub data.
//   GITHUB_TOKEN=... node art/contributions.mjs <login> <out.svg>
//   node art/contributions.mjs --sample <out.svg>     (made-up data, marked as such)
import { C, curve, measure, n, random, save, svg, text } from './lib.mjs';
import { cat, CAT } from './cat.mjs';

const DAY = 864e5;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

async function query(q, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: q, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(json.errors ?? json)}`);
  return json.data.user;
}

async function live(login) {
  const calendar = 'contributionCalendar{weeks{contributionDays{date contributionCount}}}';
  const user = await query(`query($login:String!){user(login:$login){createdAt
    repositories(first:100,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){nodes{primaryLanguage{name}}}}}`, { login });
  const days = new Map();
  for (let y = new Date(user.createdAt).getUTCFullYear(); y <= new Date().getUTCFullYear(); y++) {
    const u = await query(`query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){${calendar}}}}`,
      { login, from: `${y}-01-01T00:00:00Z`, to: `${y}-12-31T23:59:59Z` });
    for (const w of u.contributionsCollection.contributionCalendar.weeks) for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
  }
  const langs = {};
  for (const r of user.repositories.nodes) if (r.primaryLanguage) langs[r.primaryLanguage.name] = (langs[r.primaryLanguage.name] ?? 0) + 1;
  return { days, langs };
}

function sample() {
  const r = random(21), days = new Map(), today = Date.now();
  for (let i = 800; i >= 0; i--) {
    const wave = 0.5 + 0.5 * Math.sin(i / 23) * Math.sin(i / 61 + 1), weekend = [0, 6].includes(new Date(today - i * DAY).getUTCDay());
    days.set(iso(today - i * DAY), i < 9 || r() < 0.35 + wave * 0.55 ? Math.ceil(r() ** 2 * 16 * wave * (weekend ? 0.5 : 1)) : 0);
  }
  return { days, langs: { JavaScript: 5, TypeScript: 3, HTML: 3, Vue: 1, PHP: 1 } };
}

export function streaks(days, today) {
  const dates = [...days.keys()].filter((d) => d <= today).sort();
  let longest = 0, run = 0;
  for (const d of dates) { run = days.get(d) > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  // A day that has no contributions yet does not end the streak until it is over.
  let current = 0, t = Date.parse(today);
  if (!days.get(iso(t))) t -= DAY;
  while (days.get(iso(t)) > 0) { current++; t -= DAY; }
  return { longest, current };
}

function draw({ days, langs }, isSample) {
  const W = 1000, H = 672, today = iso(Date.now()), L = 84, R = 960;
  const sunday = Date.parse(today) - new Date(today).getUTCDay() * DAY, start = sunday - 52 * 7 * DAY;
  const count = (w, d) => { const k = iso(start + (w * 7 + d) * DAY); return k <= today ? days.get(k) ?? 0 : 0; };
  let year = 0;
  for (let i = 0; i < 53 * 7; i++) year += count(Math.floor(i / 7), i % 7);
  const total = [...days].reduce((s, [d, c]) => s + (d <= today ? c : 0), 0);
  const { current, longest } = streaks(days, today);
  const num = (v) => v.toLocaleString('en-US').replace(/,/g, ' ');

  let x = 40;
  const big = num(year), bigW = measure(big, 132, 'd');
  let body = `<rect width="${W}" height="${H}" fill="${C.night}"/>` + text(big, x, 132, 132, { font: 'd', fill: C.red }) + text('contributions in the last year', x + 4, 172, 27);
  x = Math.max(x + bigW, 330) + 60;
  const step = (R + 10 - x) / 3;
  for (const [v, l] of [[current, 'day streak'], [longest, 'longest streak'], [total, 'all time']]) {
    body += text(num(v), x, 132, 70, { font: 'd' }) + text(l, x + 2, 172, 27, { fill: C.ash });
    x += step;
  }

  // One ridge per weekday, one point per week; nearer ridges cover farther ones.
  const max = Math.max(1, ...Array.from({ length: 371 }, (_, i) => count(Math.floor(i / 7), i % 7)));
  const px = (w) => L + (w / 52) * (R - L);
  const tone = ['#6b0d1a', '#820f1e', '#9a1223', '#b31526', '#c9182a', '#dc1a2c', C.red];
  [1, 2, 3, 4, 5, 6, 0].forEach((d, row) => {
    const y = 288 + row * 32;
    const p = [];
    for (let w = 0; w < 53; w++) {
      p.push([px(w), y - Math.sqrt(count(w, d) / max) * 74]);
      if (w < 52) p.push([px(w + 0.5), y - Math.sqrt(Math.min(count(w, d), count(w + 1, d)) / max) * 30]);
    }
    const line = curve(p, false, y);
    body += `<path fill="${C.night}" d="${line}V${y + 4}H${L}Z"/><path fill="${tone[row]}" opacity=".3" d="${line}V${y + 1}H${L}Z"/><path fill="none" stroke="${tone[row]}" stroke-width="2.6" stroke-linejoin="round" d="${line}"/>`;
    body += text(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d], 40, y + 2, 21, { fill: C.ash });
  });
  let last = -9;
  for (let w = 0; w < 52; w++) {
    const a = new Date(start + w * 7 * DAY);
    if (a.getUTCDate() <= 7 && w - last > 3) { body += text(a.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), px(w), 548, 22, { fill: C.ash }); last = w; }
  }
  body += `<rect y="488" width="${W}" height="36" fill="${C.red}"/><g class="run"><g transform="translate(0 521) scale(.17)">${cat({ ...CAT, seconds: 0.6 })}</g></g>`;

  const top = Object.entries(langs).sort((a, b) => b[1] - a[1]), shown = top.slice(0, 5);
  if (shown.length) {
    const sum = shown.reduce((s, [, c]) => s + c, 0), shades = [C.red, '#b8162a', '#8d0d1c', '#64101d', '#430a14'];
    body += text('Main languages of my public repos', 40, 594, 22, { fill: C.ash });
    // Every language gets room for its label; what is left is shared by count.
    const label = ([name, c]) => `${name} ${c}`, pad = (i) => (i ? 28 : 54);
    const least = shown.map((l, i) => measure(label(l), 26) + pad(i)), spare = Math.max(0, W - least.reduce((s, w) => s + w, 0));
    let at = 0;
    shown.forEach((l, i) => {
      const w = least[i] + spare * (l[1] / sum);
      body += `<rect x="${n(at)}" y="612" width="${n(w + 1)}" height="60" fill="${shades[i]}"/>` + text(label(l), at + (i ? 14 : 40), 651, 26, { fill: i ? C.bone : C.black });
      at += w;
    });
  }
  if (isSample) body += text('Sample data', R, 594, 22, { fill: C.bone, anchor: 'end' });
  return svg(W, H, `${year} contributions in the last year, ${current} day streak, longest streak ${longest} days, ${total} all time${isSample ? ' (sample data)' : ''}`, body,
    { css: '.run{animation:run 13s linear infinite}@keyframes run{from{transform:translateX(-60px)}to{transform:translateX(1060px)}}' });
}

const [who, file] = process.argv.slice(2);
if (!who || !file) { console.error('usage: contributions.mjs <login|--sample> <out.svg>'); process.exit(2); }
const isSample = who === '--sample';
save(file, draw(isSample ? sample() : await live(who), isSample));
