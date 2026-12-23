import { GOODS, HORIZON, LEVELS, history, plan, simulate } from './model.js';

const $ = id => document.getElementById(id), form = $('form'), NS = 'http://www.w3.org/2000/svg';
const f = form.elements, today = new Date();
const date = d => { const x = new Date(today); x.setDate(x.getDate() + d); return x.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }); };
const plural = (n, a, b, c) => { const x = n % 10, y = n % 100; return `${n} ${x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c}`; };
const days = n => plural(n, 'день', 'дня', 'дней');
const svg = (tag, attrs, parent, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  parent?.append(e);
  return e;
};
for (const [key, [name]] of Object.entries(GOODS)) {
  const label = document.createElement('label'), input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'good', value: key, checked: key === 'coffee' });
  label.append(input, name);
  $('goods').append(label);
}
Object.assign(f.have, { value: 180 }); f.lead.value = 7; f.cycle.value = 14; f.level.value = 2;

let result, width;
const M = { left: 44, right: 12, top: 24, bottom: 34 };
const root = svg('svg', { role: 'img' }, $('chart'));
const back = svg('g', {}, root), area = svg('path', { class: 'area' }, root), line = svg('path', { class: 'stock' }, root);
const front = svg('g', {}, root), cursor = svg('line', { class: 'cursor', visibility: 'hidden' }, root);
let X, Y, height;

function draw() {
  width = Math.max(300, $('chart').clientWidth);
  height = width < 600 ? 280 : 340;
  root.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const { days: d, orders, point } = result;
  const raw = Math.max(point, +f.have.value, ...d.map(x => x.stock)) * 1.05 / 4, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw), top = step * 4;
  X = i => M.left + i / (HORIZON - 1) * (width - M.left - M.right);
  Y = v => height - M.bottom - v / top * (height - M.top - M.bottom);
  back.replaceChildren(); front.replaceChildren();
  for (let i = 0; i <= 4; i++) {
    svg('line', { x1: M.left, x2: width - M.right, y1: Y(i * step), y2: Y(i * step), class: 'grid-line' }, back);
    svg('text', { x: M.left - 8, y: Y(i * step) + 5, 'text-anchor': 'end' }, back, Math.round(i * step));
  }
  const every = width < 600 ? 28 : 14;
  for (let i = 0; i < HORIZON; i += every) svg('text', { x: X(i), y: height - 8, 'text-anchor': i ? 'middle' : 'start' }, back, i ? date(i) : 'Сегодня');
  const path = d.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.stock).toFixed(1)}`).join('');
  // d задаётся и стилем: так Chrome и Firefox плавно переводят одну линию в другую
  for (const [node, shape] of [[line, path], [area, `${path}L${X(HORIZON - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`]]) { node.setAttribute('d', shape); node.style.d = `path("${shape}")`; }
  svg('line', { x1: M.left, x2: width - M.right, y1: Y(point), y2: Y(point), class: 'point' }, front);
  svg('text', { x: width - M.right, y: Y(point) - 8, 'text-anchor': 'end' }, front, `Пора заказывать: ${point}`);
  const w = Math.max(3, (width - M.left - M.right) / HORIZON - 2);
  d.forEach((x, i) => { if (x.lost) svg('rect', { x: X(i) - w / 2, y: Y(0) - 7, width: w, height: 7, class: 'lost' }, front); });
  for (const o of orders) svg('circle', { cx: X(o.day), cy: Y(d[o.day].stock), r: 6, class: 'order' }, front);
  root.setAttribute('aria-label', `График остатка на 60 дней. Заказов: ${orders.length}. Дней без товара: ${d.filter(x => x.lost).length}.`);
}

function hint(i) {
  const d = result.days, lost = d.filter(x => x.lost).length;
  if (i === undefined) {
    cursor.setAttribute('visibility', 'hidden');
    $('tip').textContent = lost ? `Красным отмечены дни, когда товара не хватило: ${lost}.` : 'Точки показывают дни заказа. Товара хватает на все 60 дней.';
    return;
  }
  const order = result.orders.find(o => o.day === i);
  for (const [k, v] of Object.entries({ x1: X(i), x2: X(i), y1: M.top, y2: Y(0), visibility: 'visible' })) cursor.setAttribute(k, v);
  $('tip').textContent = `${date(i)}: остаток ${d[i].stock} шт.` + (d[i].lost ? `, не хватило ${d[i].lost} шт.` : '') + (order ? `, заказать ${order.size} шт.` : '');
}

function update() {
  const lead = +f.lead.value, cycle = +f.cycle.value, [level, z] = LEVELS[+f.level.value], have = +f.have.value;
  const sales = history(f.good.value), p = { ...plan(sales, { lead, cycle, z }), lead }, demand = sales.slice(-HORIZON);
  $('have-out').textContent = `${have} шт.`;
  $('lead-out').textContent = days(lead);
  $('cycle-out').textContent = days(cycle);
  $('level-out').textContent = `в ${level}% случаев`;
  f.level.setAttribute('aria-valuetext', `${level}%`);
  const real = simulate(demand, have, p), idle = simulate(demand, have, p, false), first = real.orders[0];
  result = { ...($('orders').checked ? real : idle), point: p.point };
  $('answer').textContent = !first ? 'Заказывать пока не нужно' : first.day ? `Закажите ${first.size}\u00a0шт. через ${days(first.day)}` : `Закажите ${first.size}\u00a0шт. сегодня`;
  $('why').textContent = `В день уходит около ${Math.round(p.mean)} шт. Пора заказывать, когда останется ${p.point} шт., из них ${p.safety} это запас на скачки спроса.`
    + (idle.empty >= 0 ? ` Без заказа товар кончится ${idle.empty ? date(idle.empty) : 'сегодня'}.` : '');
  draw();
  hint();
}
form.addEventListener('input', update);
form.addEventListener('submit', e => e.preventDefault());
$('orders').addEventListener('change', update);
root.addEventListener('pointermove', e => {
  const r = root.getBoundingClientRect(), i = Math.round(((e.clientX - r.left) / r.width * width - M.left) / (width - M.left - M.right) * (HORIZON - 1));
  hint(Math.min(HORIZON - 1, Math.max(0, i)));
});
root.addEventListener('pointerleave', () => hint());
update();
new ResizeObserver(() => { if ($('chart').clientWidth !== width) { draw(); hint(); } }).observe($('chart'));
