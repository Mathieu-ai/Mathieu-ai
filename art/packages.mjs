// Draws the npm package banners from the packages' own source and npm data:
// version, downloads, dependencies and the functions in every module.
//   node art/packages.mjs <out-dir>
import { C, measure, n, save, svg, text } from './lib.mjs';

const GF = 'generic-functions.mlai', XJ = 'excel-to-json.mlai';
const SRC = 'https://raw.githubusercontent.com/Mathieu-ai/generic-functions/HEAD/src';
const num = (v) => v.toLocaleString('en-US').replace(/,/g, ' ');

async function get(url, type = 'json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res[type]();
}

async function npm(name) {
  const { version, dependencies } = await get(`https://registry.npmjs.org/${name}/latest`);
  let line = `v${version}`;
  try {
    line += `, ${num((await get(`https://api.npmjs.org/downloads/point/last-month/${name}`)).downloads)} downloads last month`;
  } catch (e) { // the version alone is still worth showing
    console.warn(String(e));
  }
  return { line, deps: Object.keys(dependencies ?? {}).length };
}

// Exported functions per file, following the export list of src/<folder>/index.ts.
async function modules(folder) {
  const index = await get(`${SRC}/${folder}/index.ts`, 'text');
  const names = [...index.matchAll(/^export \* from '\.\/(\w+)'/gm)].map((m) => m[1]);
  return Promise.all(names.map(async (name) => {
    const code = await get(`${SRC}/${folder}/${name}.ts`, 'text');
    return [name, new Set([...code.matchAll(/^export (?:default )?(?:async )?(?:const|function) (\w+)/gm)].map((m) => m[1])).size];
  }));
}

// Shows item i of `count` in turn, `each` seconds apiece.
const turns = (name, count, each) => `.${name}{opacity:0;animation:${name} ${count * each}s linear infinite}@keyframes ${name}{0%,${n(100 / count - 2)}%{opacity:1}${n(100 / count)}%,${98}%{opacity:0}100%{opacity:1}}`;
const wait = (i, each) => `style="animation-delay:${i * each}s"`;

// Real calls with the results the package returns, and the module each lives in.
const CALLS = [
  ['array', 'chunk([1, 2, 3, 4, 5], 2)', '[[1, 2], [3, 4], [5]]'],
  ['string', "camelCase('dark red cat')", "'darkRedCat'"],
  ['collection', 'groupBy([1, 2, 3, 4], parity)', '{ odd: [1, 3], even: [2, 4] }'],
  ['object', "get({ a: { b: 7 } }, 'a.b')", '7'],
  ['number', 'clamp(42, 0, 10)', '10'],
];

function genericFunctions({ line, deps }, core, utils) {
  const W = 1000, H = 450, each = 2.6, floor = 398;
  // Tiles shrink if the biggest module outgrows the wall.
  const cell = Math.min(12.4, 137 / Math.ceil(Math.max(...core.map(([, c]) => c)) / 6)), tile = n(cell - 2.4);
  const total = [...core, ...utils].reduce((s, [, c]) => s + c, 0);
  const about = `${total} typed functions, ${deps ? `${deps} dependencies` : 'zero dependencies'}`;
  let body = `<rect width="${W}" height="${H}" fill="${C.red}"/><rect y="206" width="${W}" height="${H - 206}" fill="#b31224"/><path fill="${C.black}" d="M640 0H${W}V206H580Z"/>`
    + text('generic-functions', 40, 88, 74, { font: 'd', fill: C.black }) + text(about, 42, 130, 30, { fill: C.black }) + text(line, 41, 180, 34, { font: 'd' });
  CALLS.forEach(([, call, result], i) => {
    body += `<g class="t" ${wait(i, each)}>${text(call, 652, 84, 31)}${text(result, 646, 142, Math.min(38, 320 / measure(result, 1, 'd')), { font: 'd', fill: C.red })}</g>`;
  });
  const cols = [...core].sort((a, b) => b[1] - a[1]), step = (W - 72) / cols.length;
  cols.forEach(([name, count], i) => {
    const x = 40 + i * step, rows = Math.ceil(count / 6), k = CALLS.findIndex(([m]) => m === name);
    let d = '';
    for (let j = 0; j < count; j++) d += `M${n(x + (j % 6) * cell)} ${n(floor - (Math.floor(j / 6) + 1) * cell)}h${tile}v${tile}h-${tile}z`;
    body += `<path fill="${C.black}" d="${d}"/>${k < 0 ? '' : `<path class="t" ${wait(k, each)} fill="${C.bone}" d="${d}"/>`}`
      + text(count, x - 1, floor - rows * cell - 9, 30, { font: 'd' }) + text(name, x, 428, 22);
  });
  return svg(W, H, `generic-functions, ${line}: ${about}. ${cols.map((c) => c.join(' ')).join(', ')}`, body, { css: turns('t', CALLS.length, each) });
}

function excelToJson({ line }) {
  const W = 1000, H = 424, each = 1.8;
  let body = `<rect width="${W}" height="${H}" fill="${C.night}"/><rect y="206" width="${W}" height="${H - 206}" fill="#25080d"/>`
    + text('excel-to-json', 40, 88, 74, { font: 'd', fill: C.red }) + text('Spreadsheets to nested JSON', 42, 130, 30) + text(line, 41, 180, 34, { font: 'd' });
  // What it reads.
  [['.xlsx', 636, 34], ['.xls', 750, 34], ['.csv', 848, 34], ['Google Sheets', 618, 110]].forEach(([label, x, y], i) => {
    const w = measure(label, 38, 'd') + 48;
    body += `<path fill="${[C.red, '#c31426', '#8d0d1c', C.dried][i]}" d="M${x + 14} ${y}H${n(x + w)}l-14 60H${x}Z"/>` + text(label, x + 24, y + 43, 38, { font: 'd', fill: i ? C.bone : C.black });
  });
  body += text('or any URL', 860, 150, 30, { fill: C.ash });
  // One real conversion: dotted column names become nested keys.
  const cols = [['name', 40, 96, ['John', 'Jane']], ['address.street', 140, 206, ['123 Main St', '8 Rue Oberkampf']], ['address.city', 350, 172, ['Paris', 'Lyon']]];
  cols.forEach(([head, x, w, cells], i) => {
    body += `<rect x="${x}" y="240" width="${w}" height="46" fill="#8d0d1c"/><rect class="s" ${wait(i, each)} x="${x}" y="240" width="${w}" height="46" fill="${C.red}"/>` + text(head, x + 14, 272, 27);
    cells.forEach((c, r) => { body += `<rect x="${x}" y="${290 + r * 50}" width="${w}" height="46" fill="${C.ember}"/>${r ? '' : `<rect class="s" ${wait(i, each)} x="${x}" y="290" width="${w}" height="46" fill="${C.blood}"/>`}` + text(c, x + 14, 322 + r * 50, 27); });
  });
  body += `<path fill="${C.red}" d="M546 304H570V286L606 315 570 344V326H546Z"/>`;
  [['{ "name": "John",', 0, 0], ['"address": {', 18, -1], ['"street": "123 Main St",', 46, 1], ['"city": "Paris"', 46, 2], ['} }', 18, -1]].forEach(([s, dx, i], r) => {
    const y = 232 + r * 35;
    body += (i < 0 ? '' : `<rect class="s" ${wait(i, each)} x="632" y="${y}" width="330" height="34" fill="${C.red}"/>`) + text(s, 646 + dx, y + 26, 28);
  });
  return svg(W, H, `excel-to-json, ${line}: turns .xlsx, .xls, .csv and Google Sheets into nested JSON`, body, { css: turns('s', 3, each) });
}

const [dir] = process.argv.slice(2);
if (!dir) { console.error('usage: packages.mjs <out-dir>'); process.exit(2); }
const [gf, xj, core, utils] = await Promise.all([npm(GF), npm(XJ), modules('core'), modules('utils')]);
save(`${dir}/pkg-generic-functions.svg`, genericFunctions(gf, core, utils));
save(`${dir}/pkg-excel-to-json.svg`, excelToJson(xj));
