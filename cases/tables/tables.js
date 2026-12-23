import { TABLES, book, isFree, suggest } from './hall.js';

const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg', KEY = 'portfolio-tables';
const svg = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.append(e);
  return e;
};
const clock = m => `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const days = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + 1 + i); return d; });
const nameOf = day => new Date(day + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

// Чужие брони: для каждого дня свои, но всегда одинаковые
const others = days.flatMap(d => TABLES.flatMap(t => [780, 1080, 1200].flatMap((time, i) =>
  (t.id * 5 + d.getDate() * 3 + i * 4) % 7 < 2 ? [{ table: t.id, day: iso(d), time: time + (t.id % 2) * 30, guests: Math.max(1, t.seats - (d.getDate() % 2)) }] : [])));

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]'), known = new Set(days.map(iso));
    // Прошедшие и испорченные записи пропускаем, остальные проходят обычную проверку
    return saved.filter(b => known.has(b?.day)).reduce((list, b) => {
      const r = book([...others, ...list], b);
      return r.bookings ? [...list, r.bookings.at(-1)] : list;
    }, []);
  } catch { return []; }
}
let own = load(), day = iso(days[0]), time = 1140, guests = 2, selected = null, message = '';
const all = () => [...others, ...own];

/* План */
const plan = $('plan'), defs = svg('defs', {}, plan);
const tile = svg('pattern', { id: 'tile', width: 60, height: 60, patternUnits: 'userSpaceOnUse' }, defs);
svg('rect', { width: 60, height: 60, fill: '#fff' }, tile);
svg('path', { d: 'M30 6L54 30 30 54 6 30zM0 0l12 12M60 0L48 12M0 60l12-12M60 60L48 48', fill: 'none', stroke: '#DCE6FA', 'stroke-width': 3 }, tile);
svg('rect', { x: 8, y: 8, width: 984, height: 704, rx: 14, fill: 'url(#tile)', class: 'floor' }, plan);
for (const x of [80, 280, 480]) svg('line', { x1: x, y1: 8, x2: x + 120, y2: 8, class: 'window' }, plan);
const bar = svg('g', { 'aria-hidden': true }, plan);
svg('path', { d: 'M880 712V560q0-20 20-20h92v172z', fill: '#1F3FB5' }, bar);
Object.assign(svg('text', { x: 937, y: 632, fill: '#fff', 'font-size': 26, 'font-weight': 800, 'text-anchor': 'middle' }, bar), { textContent: 'Бар' });

for (const t of TABLES) {
  const g = svg('g', { class: 'table', tabindex: 0, role: 'button', transform: `translate(${t.x} ${t.y})` }, plan);
  const w = t.seats > 2 ? 52 + t.seats / 2 * 44 : 90, h = 90, side = t.seats / 2;
  for (let i = 0; i < t.seats; i++) {
    const cx = t.seats > 2 ? (i % side - (side - 1) / 2) * 62 : 0, cy = (i < side ? -1 : 1) * 66;
    svg('rect', { x: cx - 21, y: cy - 16, width: 42, height: 32, rx: 11, class: 'chair' }, g);
    svg('circle', { cx, cy, r: 13, class: 'person' }, g).style.transitionDelay = i * 40 + 'ms';
  }
  svg('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: t.seats === 2 ? 45 : 14, class: 'top' }, g);
  svg('text', {}, g).textContent = t.id;
  t.node = g;
  const choose = () => {
    if (state(t) !== 'free') { message = { busy: 'Этот стол занят в выбранное время.', small: `За этим столом мест: ${t.seats}.`, mine: 'Это ваша бронь.' }[state(t)]; selected = null; }
    else { selected = t.id; message = ''; }
    render();
  };
  g.addEventListener('click', choose);
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
}
function state(t) {
  if (!isFree(own, t.id, day, time)) return 'mine';
  if (!isFree(others, t.id, day, time)) return 'busy';
  return t.seats < guests ? 'small' : 'free';
}

function render() {
  if (selected && state(TABLES.find(t => t.id === selected)) !== 'free') selected = null;
  const words = { mine: 'ваша бронь', busy: 'занят', small: 'мал для компании', free: 'свободен' };
  const fits = [];
  for (const t of TABLES) {
    const s = state(t);
    t.node.setAttribute('class', `table ${s}${t.id === selected ? ' sel' : ''}`);
    t.node.setAttribute('aria-label', `Стол ${t.id}, мест ${t.seats}, ${t.place}, ${words[s]}`);
    t.node.setAttribute('aria-pressed', t.id === selected);
    t.node.setAttribute('aria-disabled', s !== 'free');
    if (s === 'free') fits.push(t);
  }
  $('clock').textContent = clock(time);
  $('guests').textContent = guests;
  $('less').disabled = guests === 1;
  $('more').disabled = guests === 8;
  $('book').disabled = !selected;
  const t = TABLES.find(x => x.id === selected);
  $('chosen').textContent = t ? `Стол ${t.id} ${t.place}` : message || (fits.length ? 'Выберите стол на плане' : 'Свободных столов нет');
  $('note').textContent = t ? `${nameOf(day)}, ${clock(time)}–${clock(time + 120)}, гостей: ${guests}` : fits.length ? `Подходящих столов: ${fits.length}` : 'Попробуйте другое время.';
  $('own').replaceChildren(...own.length ? own.map((b, i) => {
    const li = document.createElement('li'), drop = document.createElement('button');
    drop.type = 'button';
    drop.textContent = 'Отменить бронь';
    drop.onclick = () => { own.splice(i, 1); message = 'Бронь отменена'; save(); };
    li.append(`${nameOf(b.day)}, ${clock(b.time)}, стол ${b.table}, гостей: ${b.guests}`, drop);
    return li;
  }) : [Object.assign(document.createElement('li'), { className: 'none', textContent: 'Пока пусто. Бронь появится здесь и сохранится в этом браузере.' })]);
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(own)); } catch { /* в приватном режиме брони живут до закрытия вкладки */ }
  render();
}

for (const [i, d] of days.entries()) {
  const label = document.createElement('label'), input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'day', value: iso(d), checked: !i });
  input.onchange = () => { day = input.value; message = ''; render(); };
  label.append(input, d.toLocaleDateString('ru-RU', { weekday: 'short' }), document.createElement('br'), String(d.getDate()));
  $('days').append(label);
}
$('time').addEventListener('input', e => { time = +e.target.value; message = ''; render(); });
$('less').addEventListener('click', () => { guests--; message = ''; render(); });
$('more').addEventListener('click', () => { guests++; message = ''; render(); });
$('best').addEventListener('click', () => { selected = suggest(all(), day, time, guests)?.id ?? null; message = selected ? '' : 'Свободных столов нет'; render(); });
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const r = book(all(), { table: selected, day, time, guests });
  message = r.error ?? `Готово, стол ${selected} ваш`;
  if (r.bookings) own = [...own, r.bookings.at(-1)];
  selected = null;
  save();
});
render();
