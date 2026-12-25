import { $, calm, dayName, inDays, money } from '../site.js';

const BOUQUETS = [
  { id: 'white', name: 'Тише', note: 'Белые тюльпаны в мятной бумаге', price: 14000 },
  { id: 'garden', name: 'Садовая дорожка', note: 'Пионы, эустома и эвкалипт', price: 24000 },
  { id: 'bright', name: 'Рынок в субботу', note: 'Тюльпаны всех цветов сразу', price: 16500 },
  { id: 'peony', name: 'Едва донести', note: 'Пионы и кустовые розы, огромная охапка', price: 32000 },
  { id: 'field', name: 'Сбежать в поле', note: 'Космея, рудбекия и колосья', price: 13500 },
  { id: 'tender', name: 'Первое свидание', note: 'Гвоздики и пудровые розы в дымке', price: 18000 },
  { id: 'tulip', name: 'Утро на кухне', note: 'Розовые махровые тюльпаны', price: 12000 },
];
const SIZES = [['Скромный', 1], ['Щедрый', 1.5], ['Охапка', 2.2]];
let bouquet = BOUQUETS[3], size = SIZES[0];

const press = (box, list, make, pick) => {
  const all = list.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    make(b, item, i);
    b.onclick = () => { pick(item); render(); };
    return b;
  });
  $(box).append(...all);
  return chosen => all.forEach((b, i) => b.setAttribute('aria-pressed', list[i] === chosen));
};
const markFan = press('fan', BOUQUETS, (b, item, i) => {
  const img = new Image(760, 1013);
  img.src = item.id + '.webp'; img.alt = item.name;
  b.style.setProperty('--i', i - (BOUQUETS.length - 1) / 2);
  b.append(img);
}, item => { bouquet = item; });
const markSize = press('sizes', SIZES, (b, [name]) => { b.textContent = name; }, item => { size = item; });

const cost = () => Math.round(bouquet.price * size[1] / 100) * 100;
function render() {
  markFan(bouquet); markSize(size);
  $('title').textContent = bouquet.name;
  $('note').textContent = bouquet.note;
  $('price').textContent = `Выбрать, ${money(cost())}`;
  $('post-img').src = bouquet.id + '.webp';
  $('done').textContent = '';
}
const write = () => { $('post-text').textContent = $('text').value || 'Здесь будет ваш текст'; };
$('text').addEventListener('input', write);
$('day').min = inDays(1); $('day').max = inDays(60); $('day').value = inDays(1);
$('form').addEventListener('submit', e => {
  e.preventDefault();
  $('done').textContent = `«${bouquet.name}» доставим ${dayName($('day').value)}, стоимость ${money(cost())}. Это демо, заказ никуда не отправлен.`;
});
render();
write();

// Стебли раскрываются из одной точки, когда фотографии готовы
if (!calm) {
  const fan = $('fan');
  fan.classList.add('closed');
  Promise.all([...fan.querySelectorAll('img')].map(i => i.decode().catch(() => {}))).then(() => setTimeout(() => fan.classList.remove('closed'), 150));
}
