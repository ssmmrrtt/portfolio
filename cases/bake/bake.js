import { $, calm, inDays, money } from '../site.js';
import { HISTORY, MAX, WEEK, best, outlook } from './model.js';

/* Утро пекарни: снимки раскрываются кругом, часы бегут вместе с прокруткой */
const MORNING = [[190, 'Масло'], [215, 'Яйца'], [320, 'Тесто'], [390, 'Печь'], [420, 'Готово']]; // минуты от полуночи
const frames = [...$('frames').children], last = MORNING.length - 1;
function morning() {
  const r = $('dawn').getBoundingClientRect(), p = calm ? last : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight) / .94)) * last;
  // полпути снимок стоит, полпути сменяется следующим
  const i = Math.min(last - 1, Math.floor(p)), f = Math.min(1, Math.max(0, (p - i - .4) / .6)), k = f * f * (3 - 2 * f);
  frames.forEach((img, n) => img.style.setProperty('--c', n <= i ? '150%' : n === i + 1 ? k * 78 + '%' : '0%'));
  const m = Math.round(MORNING[i][0] + (MORNING[i + 1][0] - MORNING[i][0]) * k), word = MORNING[k > .5 ? i + 1 : i][1];
  $('clock').textContent = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  if ($('word').textContent === word) return;
  $('word').textContent = word;
  if (!calm) $('word').animate({ clipPath: ['inset(100% 0 -10% 0)', 'inset(-10% 0 -10% 0)'], transform: ['translateY(35%)', 'none'] }, { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
}
addEventListener('scroll', morning, { passive: true });
addEventListener('resize', morning);
morning();

const NAMES = ['в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу', 'в воскресенье'];
const NS = 'http://www.w3.org/2000/svg', W = 1000, H = 260;
const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); $('graph').append(e); return e; };
let day = (new Date(inDays(1) + 'T12:00').getDay() + 6) % 7; // завтра, неделя с понедельника

const week = WEEK.map((name, i) => Object.assign(document.createElement('button'), { type: 'button', textContent: name, onclick: () => { day = i; count.value = best(HISTORY[day]); draw(); } }));
$('week').append(...week);
const count = $('count'), buns = Array.from({ length: MAX }, () => document.createElement('li'));
count.max = MAX;
$('tray').append(...buns);

svg('line', { x1: 0, x2: W, y1: H, y2: H });
const area = svg('path', { class: 'area' }), curve = svg('path', {}), dot = svg('circle', { r: 9 }), tag = svg('text', {});

function draw() {
  const n = +count.value, history = HISTORY[day], now = outlook(n, history), top = best(history), sold = Math.round(now.sold);
  week.forEach((b, i) => b.setAttribute('aria-pressed', i === day));
  $('n').textContent = n;
  buns.forEach((li, i) => { li.className = i < sold ? '' : i < n ? 'left' : 'none'; });
  $('legend').textContent = `Продадим около ${sold}, останется ${n - sold}`;
  $('sum').textContent = `Средняя прибыль ${NAMES[day]} ${money(Math.round(now.profit))}. ${now.short ? `Круассанов не хватит в ${now.short} из ${history.length} дней.` : 'Хватит всем, но часть спишем.'}`;
  $('best').disabled = n === top;
  $('best').textContent = n === top ? 'Это лучший вариант' : `Испечь ${top}, это выгоднее`;
  const values = Array.from({ length: MAX + 1 }, (_, i) => outlook(i, history).profit), max = Math.max(...values), y = v => H - Math.max(0, v) / max * (H - 50);
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${i / MAX * W} ${y(v).toFixed(1)}`).join('');
  curve.setAttribute('d', line);
  area.setAttribute('d', `${line}L${W} ${H}L0 ${H}Z`);
  const x = n / MAX * W;
  dot.setAttribute('cx', x); dot.setAttribute('cy', y(values[n]));
  tag.setAttribute('x', Math.min(W - 10, Math.max(10, x))); tag.setAttribute('y', y(values[n]) - 20);
  tag.setAttribute('text-anchor', x > W * .85 ? 'end' : x < W * .15 ? 'start' : 'middle');
  tag.textContent = `${n} шт., ${money(Math.round(values[n]))}`;
}
count.addEventListener('input', draw);
$('best').onclick = () => { count.value = best(HISTORY[day]); draw(); };
count.value = 70;
draw();
