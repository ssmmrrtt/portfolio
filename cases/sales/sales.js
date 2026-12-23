import { EXAMPLES, QUERIES, SCHEMA, rows } from './data.js';

const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const mln = (v, digits = 1) => (v / 1e6).toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const filters = { city: null, category: null }, LIMIT = 200;
let db;

function query(sql) {
  const [r] = db.exec(sql);
  return r ? r.values : [];
}

/* Подсказка общая для столбцов, появляется при наведении и с клавиатуры */
function tip(node, text) {
  const on = () => {
    const r = (node.querySelector('b') ?? node).getBoundingClientRect(), t = $('tip');
    t.textContent = text();
    t.hidden = false;
    t.style.left = Math.min(innerWidth - 110, Math.max(110, r.left + r.width / 2)) + 'px';
    t.style.top = r.top + 'px';
  };
  const off = () => { $('tip').hidden = true; };
  node.addEventListener('pointerenter', on); node.addEventListener('focus', on);
  node.addEventListener('pointerleave', off); node.addEventListener('blur', off);
}
addEventListener('scroll', () => { $('tip').hidden = true; }, { passive: true });

/* Элементы создаются один раз, дальше меняются только размеры, поэтому переход плавный */
const cols = MONTHS.map(name => {
  const c = el('button', '', 'col'), label = el('span', name.slice(0, 3));
  c.type = 'button';
  c.append(el('b'), label);
  tip(c, () => c.ariaLabel);
  return c;
});
const lines = [1, 2, 3, 4].map(() => { const i = el('i'); i.append(el('span')); return i; });
$('months').append(...lines, ...cols);
function step(max) { // круглый шаг сетки: 1, 2 или 5 на степень десяти
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw);
}
const bars = {};
function hbars(field) {
  const data = query(QUERIES[field](filters)), max = data[0]?.[1] || 1, box = $(field);
  for (const [name, value] of data) {
    const b = (bars[field + name] ??= (() => {
      const n = el('button', '', 'hbar'), i = el('i');
      n.type = 'button';
      i.append(el('b'));
      n.append(el('span', name), i, el('span'));
      n.onclick = () => { filters[field] = filters[field] === name ? null : name; update(); };
      return box.appendChild(n);
    })());
    b.querySelector('b').style.width = value / max * 100 + '%';
    b.lastChild.textContent = mln(value);
    b.setAttribute('aria-pressed', filters[field] === name);
    b.classList.toggle('off', !!filters[field] && filters[field] !== name);
  }
}

function update() {
  const [[revenue, profit, units, margin]] = query(QUERIES.kpi(filters));
  $('kpi').replaceChildren(...[['Выручка', mln(revenue) + ' млн ₸'], ['Прибыль', mln(profit) + ' млн ₸'], ['Маржа', margin.toLocaleString('ru-RU') + '%'], ['Продано', units.toLocaleString('ru-RU') + ' шт.']]
    .map(([k, v]) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); return d; }));
  const months = query(QUERIES.months(filters)), s = step(Math.max(...months.map(m => m[1]))), top = s * 4;
  lines.forEach((l, i) => { l.style.bottom = (i + 1) * 25 + '%'; l.firstChild.textContent = ((i + 1) * s / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 2 }); });
  cols.forEach((c, i) => { c.firstChild.style.height = months[i][1] / top * 100 + '%'; c.ariaLabel = `${MONTHS[i].slice(0, 3)}, ${mln(months[i][1], 2)} млн ₸`; });
  hbars('city'); hbars('category');
  $('chips').replaceChildren(...Object.keys(filters).filter(k => filters[k]).map(k => {
    const b = el('button', `${filters[k]}, убрать фильтр`);
    b.type = 'button';
    b.onclick = () => { filters[k] = null; update(); };
    return b;
  }));
}

/* Редактор */
function run() {
  const started = performance.now();
  try {
    // shortcut: запрос идёт в главном потоке, бесконечный рекурсивный CTE подвесит вкладку; при больших данных вынести в Worker
    const r = db.exec($('sql').value).at(-1);
    if (!r) { $('result').replaceChildren(); $('state').textContent = 'Запрос выполнен, строк нет'; return; }
    const table = el('table'), head = table.createTHead().insertRow(), body = table.createTBody();
    const numeric = r.columns.map((_, i) => r.values.some(v => typeof v[i] === 'number'));
    r.columns.forEach((c, i) => { const th = el('th', c, numeric[i] ? 'num' : ''); th.scope = 'col'; head.append(th); });
    for (const v of r.values.slice(0, LIMIT)) {
      const tr = body.insertRow();
      v.forEach((x, i) => tr.append(el('td', x === null ? 'нет' : typeof x === 'number' ? x.toLocaleString('ru-RU') : String(x), numeric[i] ? 'num' : '')));
    }
    $('result').replaceChildren(table);
    $('state').textContent = `Строк: ${r.values.length}${r.values.length > LIMIT ? `, показаны первые ${LIMIT}` : ''}, время: ${Math.max(1, Math.round(performance.now() - started))} мс`;
  } catch (error) {
    $('result').replaceChildren();
    $('state').textContent = `Ошибка в запросе: ${error.message}`;
  }
}
function show(sql) { $('sql').value = sql; run(); }
$('lab').addEventListener('submit', e => { e.preventDefault(); run(); });
for (const id of ['margin', 'growth']) $(id).addEventListener('click', () => show(EXAMPLES[id]));
document.querySelectorAll('[data-sql]').forEach(b => b.addEventListener('click', () => {
  show(QUERIES[b.dataset.sql](filters));
  $('lab-title').scrollIntoView();
  $('sql').focus({ preventScroll: true });
}));

try {
  const vendor = new URL('../../assets/vendor/', import.meta.url).href;
  const SQL = await initSqlJs({ locateFile: f => vendor + f });
  db = new SQL.Database();
  db.run(SCHEMA);
  db.run('begin');
  const insert = db.prepare('insert into sales values (?, ?, ?, ?, ?, ?)');
  for (const r of rows()) insert.run(r);
  insert.free();
  db.run('commit');
  update();
  show(QUERIES.months(filters));
} catch (error) {
  console.error(error);
  $('kpi').textContent = 'Не удалось запустить базу в этом браузере. Обновите страницу или откройте её в свежей версии Chrome, Edge или Firefox.';
}
