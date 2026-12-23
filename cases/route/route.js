import { runPython } from '../python.js';

const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const W = 12, H = 8, MAX = 12, PACE = 3;
const depot = { x: 6, y: 4 };
let stops = [[1, 1], [10, 7], [2, 7, 60], [11, 1], [4, 2], [9, 5, 30], [1, 5]].map(([x, y, due = null]) => ({ x, y, due }));
let solve, arrivals = null, frame;

const svg = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.append(e);
  return e;
};
const blocks = (n, [one, few, many]) => {
  const a = n % 10, b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many}`;
};
const quarters = n => blocks(n, ['квартал', 'квартала', 'кварталов']);

/* Город */
const map = $('map');
for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
  const kind = x > 6 && x < 9 && y > 1 && y < 4 ? 'park' : x + y > 16 && x > 9 ? 'water' : 'block';
  svg('rect', { x: x + .2, y: y + .2, width: .6, height: .6, rx: .08, class: kind }, map);
}
for (let x = 0; x <= W; x++) svg('line', { x1: x, y1: 0, x2: x, y2: H, class: 'street' }, map);
for (let y = 0; y <= H; y++) svg('line', { x1: 0, y1: y, x2: W, y2: y, class: 'street' }, map);
const path = svg('path', { id: 'path' }, map);
svg('rect', { x: depot.x - .34, y: depot.y - .34, width: .68, height: .68, rx: .12, class: 'depot' }, map);
const pins = svg('g', {}, map);
const courier = svg('circle', { r: .2, fill: '#fff', stroke: '#F26B2A', 'stroke-width': .13, visibility: 'hidden' }, map);
for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++) if (x !== depot.x || y !== depot.y) {
  svg('circle', { cx: x, cy: y, r: .42, class: 'cross' }, map).addEventListener('click', () => toggle(x, y));
}

function toggle(x, y) {
  const at = stops.findIndex(s => s.x === x && s.y === y);
  if (at >= 0) stops.splice(at, 1);
  else if (stops.length < MAX) stops.push({ x, y, due: null });
  else { $('status').textContent = `Для примера хватит ${MAX} адресов. Нажмите на адрес, чтобы убрать его.`; return; }
  changed();
}

// Длина объезда в порядке заказов, без оптимизации
const plain = () => [...stops, depot].reduce(([sum, at], s) => [sum + Math.abs(s.x - at.x) + Math.abs(s.y - at.y), s], [0, depot])[0];

function draw() {
  pins.replaceChildren(...stops.map((s, i) => {
    const g = svg('g', { class: 'pin' });
    svg('circle', { cx: s.x, cy: s.y, r: .36 }, g);
    svg('text', { x: s.x, y: s.y + .02 }, g).textContent = i + 1;
    return g;
  }));
  $('stops').replaceChildren(...stops.map((s, i) => {
    const li = document.createElement('li'), n = document.createElement('b'), info = document.createElement('span');
    const select = document.createElement('select'), drop = document.createElement('button');
    n.textContent = i + 1;
    select.ariaLabel = `Срок для адреса ${i + 1}`;
    for (const [text, value] of [['В любое время', ''], ['За 30 минут', 30], ['За час', 60], ['За полтора часа', 90]]) select.add(new Option(text, value, false, String(s.due ?? '') === String(value)));
    select.onchange = () => { s.due = select.value ? +select.value : null; changed(); };
    info.append(select);
    if (arrivals) {
      const when = document.createElement('div'), late = s.due !== null && arrivals[i] > s.due;
      when.textContent = `Приедет через ${arrivals[i]} мин` + (late ? ', опоздает' : '');
      when.className = late ? 'late' : '';
      info.append(when);
    }
    drop.type = 'button';
    drop.ariaLabel = `Убрать адрес ${i + 1}`;
    drop.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>';
    drop.onclick = () => { stops.splice(i, 1); changed(); };
    li.append(n, info, drop);
    return li;
  }));
}

function changed() {
  arrivals = null;
  cancelAnimationFrame(frame);
  path.setAttribute('d', '');
  courier.setAttribute('visibility', 'hidden');
  $('before').textContent = quarters(plain());
  if (solve) calculate();
  else draw();
}

function calculate() {
  const before = plain(), answer = JSON.parse(solve(JSON.stringify(stops)));
  $('before').textContent = quarters(before);
  stops = answer.order;
  arrivals = answer.arrivals;
  $('after').textContent = quarters(answer.length);
  const saved = before - answer.length;
  $('status').textContent = answer.late ? `Ко всем сразу не успеть, опоздание ${answer.late} мин. Это лучший найденный порядок.`
    : saved > 0 ? `Короче на ${Math.round(saved / before * 100)}%, все получат заказ вовремя.` : 'Все получат заказ вовремя.';
  draw();
  if (!stops.length) return;
  path.setAttribute('d', `M${depot.x} ${depot.y}` + [...stops, depot].map(s => `H${s.x}V${s.y}`).join(''));
  const length = path.getTotalLength();
  if (calm || !length) { path.style.strokeDasharray = ''; return; }
  const start = performance.now(), ms = 900 + length * 45;
  path.style.strokeDasharray = length;
  courier.setAttribute('visibility', 'visible');
  frame = requestAnimationFrame(function step(now) {
    const p = Math.min(1, Math.max(0, (now - start) / ms)), t = 1 - (1 - p) ** 2, at = path.getPointAtLength(length * t);
    path.style.strokeDashoffset = length * (1 - t);
    courier.setAttribute('cx', at.x); courier.setAttribute('cy', at.y);
    if (p < 1) frame = requestAnimationFrame(step);
    else courier.setAttribute('visibility', 'hidden');
  });
}

$('add').addEventListener('click', () => {
  const free = [];
  for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++) if (![depot, ...stops].some(s => s.x === x && s.y === y)) free.push([x, y]);
  toggle(...free[Math.random() * free.length | 0]);
});
$('run').addEventListener('click', async () => {
  $('run').disabled = true;
  try {
    if (!solve) {
      $('status').textContent = 'Загружаю Python';
      solve = await runPython('route.py', `
import json
from route import Stop, solve, visit
def _solve(data, depot=Stop(${depot.x}, ${depot.y})):
    order = solve(depot, [Stop(**s) for s in json.loads(data)], ${PACE})
    late, length, arrivals = visit(depot, order, ${PACE})
    return json.dumps({"order": [vars(s) for s in order], "late": late, "length": length, "arrivals": arrivals})
_solve`);
      $('run').textContent = 'Пересчитать';
    }
    calculate();
  } catch (error) {
    console.error(error);
    $('status').textContent = 'Не удалось запустить Python. Проверьте интернет и нажмите ещё раз.';
  }
  $('run').disabled = false;
});
changed();
