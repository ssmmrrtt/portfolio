import { $, calm, dayName, inDays, money } from '../site.js';
import { HOUSES, quote } from './stay.js';

/* Стройка по прокрутке */
const room = $('room'), lines = [...document.querySelectorAll('.line')];
async function start() {
  const { build } = await import('./house.js'), draw = build($('gl'));
  let p = 0, raf = 0, mx = 0, my = 0, sx = 0, sy = 0;
  const goal = () => { const r = $('build').getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
  room.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });
  function frame(t) {
    p += (goal() - p) * .1; sx += (mx - sx) * .05; sy += (my - sy) * .05;
    const { sky, dusk } = draw(p, t / 1000, sx, sy), now = p < .1 ? 0 : p > .28 && p < .6 ? 1 : p > .84 ? 2 : -1;
    room.style.setProperty('--sky', sky);
    room.classList.toggle('dusk', dusk);
    lines.forEach((l, i) => l.classList.toggle('on', i === now));
    raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe(room);
}
const flat = () => document.documentElement.classList.add('flat');
if (calm) flat(); else start().catch(error => { console.warn(error); flat(); });

/* Домики и стоимость */
$('houses').append(...HOUSES.map((h, i) => {
  const label = document.createElement('label'), input = document.createElement('input'), img = new Image(), text = document.createElement('span'), name = document.createElement('b');
  Object.assign(input, { type: 'radio', name: 'house', value: h.id, checked: !i });
  Object.assign(img, { loading: 'lazy', src: h.id + '.webp', alt: '' });
  name.textContent = h.name;
  text.append(name, `${h.note}. От ${money(h.price)} за ночь`);
  label.append(input, img, text);
  // карточка поворачивается за указателем
  if (!calm) label.addEventListener('pointermove', e => {
    const r = label.getBoundingClientRect();
    label.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 22 + 'deg');
    label.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 12 + 'deg');
  });
  label.addEventListener('pointerleave', () => label.removeAttribute('style'));
  return label;
}));
const form = $('form'), from = $('from'), to = $('to');
from.min = inDays(0); from.value = inDays(7); to.value = inDays(9);
const nightsWord = n => `${n} ${{ one: 'ночь', few: 'ночи' }[new Intl.PluralRules('ru').select(n)] ?? 'ночей'}`;
function price() {
  const house = HOUSES.find(h => h.id === form.elements.house.value), q = quote(house.price, from.value, to.value, $('sauna').checked);
  to.setCustomValidity(q.error ?? '');
  $('total').textContent = q.error ? '' : money(q.total);
  $('detail').textContent = q.error ?? nightsWord(q.nights) + (q.off ? `, скидка ${money(q.off)}` : '');
  return { house, q };
}
form.addEventListener('input', () => { $('done').textContent = ''; price(); });
form.addEventListener('submit', e => {
  e.preventDefault();
  const { house, q } = price();
  $('done').textContent = `${house.name}, заезд ${dayName(from.value)}, ${nightsWord(q.nights)}, ${money(q.total)}. Это демо, бронь никуда не отправлена.`;
});
price();
