import { $, calm } from '../site.js';
import { HOMES, SCHEMA, build } from './data.js';

const form = $('form'), cards = new Map(), num = v => v.toLocaleString('ru-RU');
const el = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const homes = n => `${n} ${{ one: 'квартира', few: 'квартиры' }[new Intl.PluralRules('ru').select(n)] ?? 'квартир'}`;
$('district').append(...[...new Set(HOMES.map(h => h[5]))].sort().map(d => new Option(d)));

function card([id, rooms, area, price, floor, district, note, diff]) {
  if (!cards.has(id)) {
    const li = el('li', ''), pic = el('div', '', 'pic'), txt = el('div', '', 'txt'), img = new Image(1000, 667);
    Object.assign(img, { src: `${id}.webp`, alt: note });
    pic.append(img);
    txt.append(el('h2', `${num(price)} млн ₸`), el('p', `Комнат: ${rooms}, ${area} м², ${floor} этаж`), el('p', `${note}. ${district} район`),
      el('span', diff ? `Метр ${diff < 0 ? 'дешевле' : 'дороже'} района на ${Math.abs(diff)}%` : 'Метр по цене района', diff < 0 ? 'deal good' : 'deal'));
    li.append(pic, txt);
    cards.set(id, li);
  }
  return cards.get(id);
}
function show(db) {
  const f = { max: +$('max').value, rooms: +form.elements.rooms.value, district: $('district').value, sort: $('sort').value };
  $('cost').textContent = `до ${num(f.max)} млн ₸`;
  const { sql, params } = build(f), rows = db.exec(sql, params)[0]?.values ?? [];
  $('code').textContent = Object.entries(params).reduce((s, [k, v]) => s.replaceAll(k, typeof v === 'string' ? `'${v}'` : v), sql);
  $('found').textContent = rows.length ? `Нашлось: ${homes(rows.length)}, в среднем ${num(Math.round(rows.reduce((s, r) => s + r[3] / r[2], 0) / rows.length * 1000))} тыс. ₸ за метр` : 'Таких квартир нет. Поднимите цену или снимите фильтр.';
  // Карточки не исчезают рывком: оставшиеся переезжают, новые проявляются
  const grid = $('grid'), before = new Map([...grid.children].map(c => [c, c.getBoundingClientRect()]));
  grid.replaceChildren(...rows.map(card));
  if (calm) return;
  for (const c of grid.children) {
    const a = before.get(c), b = c.getBoundingClientRect(), opts = { duration: 550, easing: 'cubic-bezier(.22,1,.36,1)' };
    if (!a) c.animate({ opacity: [0, 1], transform: ['scale(.92)', 'none'] }, opts);
    else if (a.left !== b.left || a.top !== b.top) c.animate({ transform: [`translate(${a.left - b.left}px,${a.top - b.top}px)`, 'none'] }, opts);
  }
}
/* Город отъезжает в окно, вокруг проявляется комната и карточки квартир */
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PLACES = [[3, 14, -24], [3, 9, 22], [8, 55, -16], [8, 53, 18]]; // отступ от своего края %, top %, поворот
const flats = [9, 5, 3, 10].map((id, i) => {
  const h = HOMES.find(x => x[0] === id), f = el('figure', ''), img = new Image(1000, 667);
  img.src = `${id}.webp`; img.alt = '';
  f.append(img, el('figcaption', `${num(h[3])} млн ₸, ${h[2]}\u00a0м²`));
  f.style[i % 2 ? 'right' : 'left'] = PLACES[i][0] + '%'; f.style.top = PLACES[i][1] + '%';
  return f;
});
if (!calm) {
  $('flats').append(...flats);
  let p = 0, raf = 0;
  const frame = () => {
    const r = $('view').getBoundingClientRect(), goal = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    p += (goal - p) * .12;
    const k = step(0, .62, p);
    $('room').style.setProperty('--k', k);
    $('pane').classList.toggle('on', p > .01);
    $('claim').style.opacity = step(.62, .8, p);
    flats.forEach((f, i) => {
      const a = step(.42 + i * .06, .72 + i * .06, p), side = i % 2 ? 1 : -1;
      f.style.opacity = Math.min(1, a * 2);
      f.style.transform = `translate3d(${(1 - a) * side * 40}vw,${(1 - a) * 30 - p * 6 * (i > 1 ? 1 : -1)}vh,${(1 - a) * 500}px) rotateY(${PLACES[i][2] * (1.8 - a)}deg)`;
    });
    raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe($('room'));
}

const vendor = '../../assets/vendor/';
try {
  const SQL = await initSqlJs({ locateFile: f => vendor + f }), db = new SQL.Database();
  db.run(SCHEMA);
  for (const h of HOMES) db.run('insert into homes values (?,?,?,?,?,?,?)', h);
  show(db);
  form.addEventListener('input', () => show(db));
} catch (error) {
  console.warn(error);
  $('found').textContent = 'База не загрузилась. Обновите страницу.';
}
