import { boot, runPython } from '../python.js';
import { $, calm } from '../site.js';

const PLACES = [
  { id: 'charyn', name: 'Чарынский каньон', text: 'Река прорезала красную породу, остальное сделал ветер. Стены Долины замков похожи на башни. Приезжайте к закату: на полчаса камень становится огненным.' },
  { id: 'kolsai', name: 'Кольсай', text: 'Три озера лежат в горах ступенями. К первому подходит дорога, ко второму ведёт тропа через ельник. Утром вода стоит так тихо, что горы видно дважды.' },
  { id: 'kaindy', name: 'Каинды', text: 'В 1911 году землетрясение обрушило склон, ущелье перекрыло, и лес ушёл под воду. Стволы елей торчат из озера до сих пор, словно мачты затонувших кораблей.' },
  { id: 'almaty', name: 'Большое Алматинское озеро', tab: 'Алматинское озеро', text: 'Бирюзовая вода совсем рядом с городом. Цвет меняется от месяца к месяцу: весной темнее, к осени почти молочный. Купаться нельзя, смотреть можно бесконечно.' },
  { id: 'astana', name: 'Астана', text: 'Байтерек задуман как дерево, на котором птица Самрук оставила золотое яйцо. Поднимитесь в шар: сверху видно левый берег и степь, которая начинается сразу за домами.' },
  { id: 'turkistan', name: 'Туркестан', text: 'Город на Шёлковом пути. Сюда едут к мавзолею Ходжи Ахмеда Ясави, его строили по приказу Тамерлана. Бирюзовые купола видно задолго до въезда.' },
  { id: 'mangystau', name: 'Мангистау', text: 'Когда-то здесь было море. Вода ушла, остались белые скалы, ракушки под ногами и тишина. Связи нет, зато ночью видно столько звёзд, сколько не бывает в городе.' },
];
const range = $('range'), trip = $('trip'), room = $('room');
const rnd = n => { const x = Math.sin(n * 127.1 + 11.3) * 43758.5453; return x - Math.floor(x); };

/* Небо из бумаги. Разрыв: белый рваный край, а внутри снимок места */
const POINTS = 110;
// Край обрыва: крупная волна плюс мелкие зубцы, у каждого разрыва свои
const edge = (seed, jag) => Array.from({ length: POINTS }, (_, i) => { const a = i / POINTS * Math.PI * 2; return 1 + .1 * Math.sin(a * 3 + seed) + .06 * Math.sin(a * 5 + seed * 2.3) + .035 * Math.sin(a * 11 + seed * 4.1) + (rnd(i * 3.1 + seed) - .5) * jag; });
const BLOBS = Array.from({ length: 8 }, (_, i) => ({ inner: edge(i * 1.7, .05), outer: edge(i * 1.7, .1) }));
const hull = (path, shape, x, y, rx, ry, grow = 0) => shape.forEach((k, i) => { const a = i / POINTS * Math.PI * 2, px = x + Math.cos(a) * (rx * k + grow * (.5 + rnd(i))), py = y + Math.sin(a) * (ry * k + grow * (.5 + rnd(i + 50))); i ? path.lineTo(px, py) : path.moveTo(px, py); });
$('scrap').style.clipPath = `polygon(${Array.from({ length: 96 }, (_, i) => {
  const s = i / 24, k = s % 1, j = rnd(i) * 2.6;
  return s < 1 ? `${k * 100}% ${j}%` : s < 2 ? `${100 - j}% ${k * 100}%` : s < 3 ? `${100 - k * 100}% ${100 - j}%` : `${j}% ${100 - k * 100}%`;
}).join()})`;
$('rip').setAttribute('d', `M0 60${Array.from({ length: 121 }, (_, i) => `L${i * 10} ${8 + rnd(i) * 26 + Math.sin(i / 6) * 9}`).join('')}L1200 60Z`);

const canvas = $('tear'), ctx = canvas.getContext('2d'), photos = PLACES.map(({ id }) => Object.assign(new Image(), { src: `${id}.webp` }));
let current = -1, opened = 0, holes = [], raf = 0, last = null;
const progress = () => { const r = trip.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * (PLACES.length - 1); };
const cover = (img, w, h) => { const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), a = img.naturalWidth * k, b = img.naturalHeight * k; ctx.drawImage(img, (w - a) / 2, (h - b) / 2, a, b); };

const tabs = PLACES.map(({ name, tab = name }, i) => Object.assign(document.createElement('button'), { type: 'button', textContent: tab, onclick: () => visit(i) }));
$('tabs').append(...tabs);
const visit = i => scrollTo({ top: trip.offsetTop + i / (PLACES.length - 1) * (trip.offsetHeight - innerHeight), behavior: calm ? 'instant' : 'smooth' });
function show(i) {
  current = i;
  $('name').textContent = PLACES[i].name;
  $('about').textContent = PLACES[i].text;
  tabs.forEach((b, n) => b.setAttribute('aria-current', n === i));
  $('tabs').scrollTo({ left: tabs[i].offsetLeft - innerWidth / 2 + tabs[i].offsetWidth / 2, behavior: calm ? 'instant' : 'smooth' });
  if (!calm) $('scrap').animate({ transform: ['translate(-12%,6%) rotate(-7deg)', 'none'], opacity: [0, 1] }, { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
}
function frame(t) {
  const p = progress(), want = Math.round(p), w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 1.5), wide = w > 900;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  // Старый разрыв закрывается, потом рвётся новый
  if (want !== current) { opened = calm || current < 0 ? 0 : opened - .09; if (opened <= 0) { opened = 0; holes = []; show(want); } }
  else opened = calm ? 1 : opened + (1 - opened) * .085;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const paper = new Path2D(), hole = new Path2D(), seed = BLOBS[current], x = wide ? w * .69 : w * .5, y = wide ? h * .47 : h * .3;
  const rx = (wide ? w * .29 : w * .46) * opened, ry = (wide ? h * .37 : h * .2) * opened;
  hull(paper, seed.outer, x + 4, y + 6, rx, ry, 26 * opened); hull(hole, seed.inner, x, y, rx, ry);
  holes = holes.filter(o => t - o.t < 1500);
  for (const o of holes) {
    const k = Math.min(1, (t - o.t) / 160) * (1 - Math.max(0, (t - o.t - 800) / 700)) * o.r;
    hull(paper, BLOBS[7].outer, o.x + 2, o.y + 3, k, k * .82, 13); hull(hole, BLOBS[7].inner, o.x, o.y, k, k * .82);
  }
  ctx.shadowColor = '#0a1f4a88'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fbf8f1'; ctx.fill(paper);
  ctx.shadowColor = 'transparent';
  if (photos[current].naturalWidth) { ctx.save(); ctx.clip(hole); cover(photos[current], w, h); ctx.restore(); }
  raf = requestAnimationFrame(frame);
}
new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe(room);
if (!calm) room.addEventListener('pointermove', e => {
  if (e.target !== canvas) { last = null; return; }
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (last && Math.hypot(x - last[0], y - last[1]) < 34) return;
  last = [x, y];
  holes.push({ x, y, t: performance.now(), r: 52 + rnd(x) * 34 });
  if (holes.length > 26) holes.shift();
});

/* Маршрут */
const cards = PLACES.map(({ id, name }, i) => {
  const li = document.createElement('li'), b = document.createElement('button'), img = new Image();
  li.dataset.id = id; b.type = 'button';
  Object.assign(img, { src: `${id}.webp`, alt: '', loading: 'lazy' });
  b.append(img, name); b.onclick = () => visit(i);
  li.append(b);
  return li;
});
$('strip').append(...cards);
const km = n => `${new Intl.NumberFormat('ru-RU').format(n)} км`;
const places = n => `${n} ${{ one: 'место', few: 'места' }[new Intl.PluralRules('ru').select(n)] ?? 'мест'}`;
let plan, shown = '';

function draw() {
  $('limit').textContent = `До ${km(range.value)}`;
  range.setAttribute('aria-valuetext', km(range.value));
  if (!plan) return;
  const [total, order] = JSON.parse(plan(+range.value));
  $('said').textContent = order.length ? `Успеете: ${places(order.length)}, круг ${km(Math.round(total))} по прямой, старт и финиш в Алматы` : 'Для такого расстояния маршрута нет, добавьте километров';
  if (order.join() === shown) return;
  shown = order.join();
  // Запоминаем места карточек, переставляем и плавно едем со старого места на новое
  const before = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
  const rank = c => order.includes(c.dataset.id) ? order.indexOf(c.dataset.id) : 99;
  $('strip').append(...[...cards].sort((a, b) => rank(a) - rank(b)));
  $('strip').scrollLeft = 0;
  for (const c of cards) {
    c.classList.toggle('off', rank(c) === 99);
    if (calm) continue;
    const a = before.get(c), b = c.getBoundingClientRect();
    c.animate({ transform: [`translate(${a.left - b.left}px,${a.top - b.top}px)`, 'none'] }, { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
}
range.addEventListener('input', draw);
draw();
plan = await boot($('said'), () => runPython('trip.py', `
import json
from trip import plan
lambda limit: json.dumps(plan(limit))`));
draw();
