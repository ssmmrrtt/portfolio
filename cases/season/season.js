import { $ } from '../site.js';
import { FRUITS, cheapest, curve, swing } from './prices.js';

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const num = n => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(n);
const el = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });

const photos = FRUITS.map(f => Object.assign(new Image(), { src: f.id + '.webp', alt: '' }));
$('fill').append(...photos);
const kinds = FRUITS.map(f => {
  const b = el('button');
  b.type = 'button';
  b.append(Object.assign(new Image(48, 48), { src: f.id + '.webp', alt: '' }), f.name);
  b.onclick = () => show(f);
  return b;
});
$('kinds').append(...kinds);
const columns = MONTHS.map(m => { const b = el('button'); b.type = 'button'; b.append(el('b'), el('span', m.slice(0, 3))); return b; });
$('months').append(...columns);

function show(fruit) {
  const { prices } = fruit, line = curve(prices), best = cheapest(prices), top = Math.max(...prices) / .8;
  kinds.forEach((b, i) => b.setAttribute('aria-pressed', FRUITS[i] === fruit));
  photos.forEach((img, i) => img.classList.toggle('on', FRUITS[i] === fruit));
  document.body.style.setProperty('--tone', fruit.tone);
  $('fill').style.clipPath = `polygon(0 100%,${line.map((v, i) => `${(i / (line.length - 1) * 100).toFixed(2)}% ${(100 - v * 100).toFixed(2)}%`)},100% 100%)`;
  columns.forEach((b, i) => {
    b.style.setProperty('--h', prices[i] / top * 100 + '%');
    b.classList.toggle('best', i === best);
    b.ariaLabel = `${num(prices[i])} ₸ ${MONTHS[i].slice(0, 3)}`;
    b.firstChild.textContent = `${num(prices[i])} ₸`;
  });
  $('said').textContent = `${fruit.name}: самый дешёвый месяц ${MONTHS[best]}, ${num(prices[best])}\u00a0₸ за кило. В самый дорогой месяц цена выше в ${num(swing(prices))} раза.`;
}
show(FRUITS[0]);

$('head').append(el('th', 'Фрукт'), ...MONTHS.map(m => el('th', m.slice(0, 3))));
$('rows').append(...FRUITS.map(f => {
  const tr = el('tr'), th = el('th', f.name);
  th.scope = 'row';
  tr.append(th, ...f.prices.map((p, i) => Object.assign(el('td', num(p)), { className: i === cheapest(f.prices) ? 'low' : '' })));
  return tr;
}));
