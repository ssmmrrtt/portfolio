/* Числа взяты из запуска demo.py, суммы хранятся в тиынах, чтобы не терять точность */
const PROJECTS = {
  p4: ['БЦ «Меридиан»', 6495713886, 0, 5398877461],
  p6: ['ЖК «Зелёный берег»', 6956537997, 27578638578, 5579067708],
  p5: ['ЖК «Меридиан»', 7534405847, 24102163389, 4826693667],
  p7: ['ЖК «Парковый», очередь 1', 8113682819, 0, 0],
  p3: ['ЖК «Речной квартал»', 6797182289, 0, 4540688023],
  p1: ['ЖК «Северное сияние», корпус 1', 6405585407, 24562145168, 0],
  p2: ['ЖК «Северное сияние», корпус 2', 7686162148, 23446165746, 5268067437],
};
const SALES = 2, BUDGET = 3;
const QUEUE = [
  ['CRM', 'Речной квартал', SALES, 30175042669, [['p3', 90]]],
  ['CRM', 'ЖК Парковый 1 очередь', SALES, 27234882662, [['p7', 90]]],
  ['CRM', 'Меридиан', SALES, 22636456361, [['p5', 84], ['p4', 84]]],
  ['Excel', 'Сев. сияние к.1', BUDGET, 5098580296, [['p1', 83], ['p2', 78]]],
  ['Excel', 'Парковый, оч. 1', BUDGET, 3956082408, [['p7', 92]]],
  ['Excel', 'Общие расходы', BUDGET, 6724599327, []],
];
const chosen = QUEUE.map(() => null);
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mln = v => (v / 1e8).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };

function table(changed) {
  const sums = Object.fromEntries(Object.entries(PROJECTS).map(([id, row]) => [id, [...row]]));
  sums.none = ['Не сопоставлено', 0, 0, 0];
  QUEUE.forEach(([, , column, amount], i) => { sums[chosen[i] ?? 'none'][column] += amount; });
  const line = (cells, cls, id) => {
    const tr = el('tr', '', cls), th = el('th', cells[0]);
    th.scope = 'row';
    tr.append(th, ...cells.slice(1).map((v, i) => el('td', mln(v), changed && changed.id === id && changed.column === i + 1 ? 'hit' : '')));
    return tr;
  };
  $('rows').replaceChildren(...Object.entries(sums).map(([id, r]) => line(r, id === 'none' ? 'lost' : '', id)));
  const total = [1, 2, 3].map(c => Object.values(sums).reduce((s, r) => s + r[c], 0));
  $('foot').replaceChildren(line(['Итого', ...total]));
  const left = chosen.filter(c => !c).length;
  $('left').textContent = left === 1 ? 'Осталось одно спорное название' : `Спорных названий: ${left}`;
}

$('queue').append(...QUEUE.map(([source, name, column, amount, candidates], i) => {
  const li = el('li', ''), p = el('p', ''), title = el('span', '');
  title.append(el('span', source + ' ', 'src'), name);
  p.append(title, el('span', mln(amount) + ' млн'));
  li.append(p);
  if (!candidates.length) {
    li.append(el('p', 'Похожих проектов нет. Сумма остаётся видна в отчёте отдельной строкой.', 'none'));
    return li;
  }
  const box = el('div', '', 'cands');
  box.append(...candidates.map(([id, score]) => {
    const b = el('button', `${PROJECTS[id][0]}, похоже на ${score}%`);
    b.type = 'button';
    b.setAttribute('aria-pressed', false);
    b.onclick = () => { // повторное нажатие отменяет решение
      chosen[i] = chosen[i] === id ? null : id;
      [...box.children].forEach(x => x.setAttribute('aria-pressed', x === b && chosen[i] === id));
      table({ id: chosen[i] ?? 'none', column });
    };
    return b;
  }));
  li.append(box);
  return li;
}));
table();

/* Заголовок показывает, как разные записи сходятся к одному названию */
const NAMES = [
  ['CRM: Жилой комплекс Северное Сияние к.2', 'ЖК «Северное сияние», корпус 2'],
  ['CRM: ЖК Зеленый берег', 'ЖК «Зелёный берег»'],
  ['Excel: Сев. сияние к.1', 'ЖК «Северное сияние», корпус 1'],
];
const GLYPHS = 'АБВГДЕЖЗИК0123456789«»/.-';
function scramble(from, to) {
  const start = performance.now(), dirty = from.split(': ')[1];
  $('from').textContent = from;
  return new Promise(done => requestAnimationFrame(function step(now) {
    const t = Math.min(1, Math.max(0, now - start - 700) / 1100), n = Math.round(dirty.length + (to.length - dirty.length) * t);
    let out = '';
    for (let i = 0; i < n; i++) out += i < t * to.length ? to[i] : t === 0 ? dirty[i] : dirty[i] === ' ' ? ' ' : GLYPHS[Math.random() * GLYPHS.length | 0];
    $('scramble').textContent = out;
    t < 1 ? requestAnimationFrame(step) : setTimeout(done, 1100);
  }));
}
if (!calm) for (const pair of NAMES) await scramble(...pair);
