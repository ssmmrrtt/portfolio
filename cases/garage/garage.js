import { $, calm, money } from '../site.js';
import { CARS, DEFAULT, PLATE, TIMES, plate, total } from './rent.js';

const LIGHTS = [
  { id: 'torch', name: 'Фонарик', note: 'Ведите курсором или пальцем', color: 'radial-gradient(#fff,#2a2d34 60%)' },
  { id: 'studio', name: 'Студия', note: 'Видно каждую царапину', color: '#e9edf2' },
  { id: 'neon', name: 'Неон', note: 'Ночь после дождя', color: 'linear-gradient(100deg,#ff2e88,#2b5bff)' },
  { id: 'amber', name: 'Закат', note: 'Солнце через ворота', color: 'linear-gradient(100deg,#ffb14a,#d63a12)' },
];
const VIEWS = [
  { id: 'body', name: 'Снаружи' },
  { id: 'seat', name: 'Сиденья', note: 'Красная кожа' },
  { id: 'wheel', name: 'Руль', note: 'Тонкий, стрелки вместо экрана' },
];
const state = { car: CARS[0], light: LIGHTS[0], view: VIEWS[0], time: TIMES[0], number: '' };
const TABS = [
  { id: 'car', name: 'Машина', list: CARS, side: c => money(c.price) },
  { id: 'light', name: 'Свет', list: LIGHTS },
  { id: 'view', name: 'Салон', list: VIEWS },
  { id: 'time', name: 'Время', list: TIMES, side: t => money(total(state.car, t, '')) },
  { id: 'number', name: 'Номер' },
];
const bay = $('bay');
let tab = TABS[0];
for (const { id } of [...CARS, ...VIEWS.slice(1)]) new Image().src = id + '.webp'; // чтобы смена шла без паузы

const tabs = TABS.map(t => {
  const b = Object.assign(document.createElement('button'), { type: 'button', role: 'tab', id: `tab-${t.id}`, textContent: t.name, onclick: () => openTab(t) });
  b.setAttribute('aria-controls', 'options');
  return b;
});
$('tabs').append(...tabs);
$('tabs').addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  const i = (TABS.indexOf(tab) + d + TABS.length) % TABS.length;
  openTab(TABS[i]); tabs[i].focus();
});

function openTab(next) {
  tab = next;
  tabs.forEach((b, i) => { b.setAttribute('aria-selected', TABS[i] === tab); b.tabIndex = TABS[i] === tab ? 0 : -1; });
  $('options').setAttribute('aria-labelledby', `tab-${tab.id}`);
  bay.classList.toggle('plated', tab.id === 'number');
  if (tab.id === 'number') {
    const label = Object.assign(document.createElement('label'), { className: 'own', textContent: `Свой номер на вечер, ${money(PLATE)}` });
    const input = Object.assign(document.createElement('input'), { value: state.number, maxLength: 12, placeholder: DEFAULT, autocomplete: 'off', spellcheck: false });
    input.oninput = () => { state.number = plate(input.value); draw(); };
    label.append(input);
    $('options').replaceChildren(label);
  } else $('options').replaceChildren(...tab.list.map(item => {
    const b = document.createElement('button'), name = document.createElement('b'), note = document.createElement('span');
    b.type = 'button'; name.textContent = item.name; note.textContent = tab.side?.(item) ?? item.note ?? state.car.name;
    if (item.color) { const dot = document.createElement('i'); dot.style.background = item.color; b.append(dot); }
    b.append(name, note);
    b.onclick = () => { state[tab.id] = item; if (tab.id === 'car') state.view = VIEWS[0]; draw(); };
    return Object.assign(b, { item });
  }));
  if (!calm) [...$('options').children].forEach((b, i) => b.animate({ opacity: [0, 1], transform: ['translateY(16px)', 'none'] }, { duration: 450, delay: i * 50, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  draw();
}
let picture = 'camaro';
function draw() {
  const { car, light, view, time, number } = state, src = view.id === 'body' ? car.id : view.id;
  for (const b of $('options').children) if (b.item) b.setAttribute('aria-pressed', b.item === state[tab.id]);
  bay.dataset.light = light.id;
  if (src !== picture) {
    picture = src;
    document.querySelectorAll('.bay img').forEach(img => { img.src = src + '.webp'; if (!calm) img.animate({ opacity: [0, 1], transform: ['scale(1.07)', 'none'] }, { duration: 1100, easing: 'cubic-bezier(.16,1,.3,1)' }); });
    $('lit').alt = view.id === 'body' ? `Автомобиль ${car.name} в тёмном гараже` : view.note;
  }
  $('name').textContent = car.name;
  $('note').textContent = car.note;
  $('number').textContent = number || DEFAULT;
  $('total').textContent = money(total(car, time, number));
  $('detail').textContent = `${time.name}, ${time.note.toLowerCase()}`;
  $('done').textContent = '';
}
openTab(TABS[0]);
$('book').onclick = () => { $('done').textContent = `${state.car.name}, ${state.time.name.toLowerCase()}, ${money(total(state.car, state.time, state.number))}. Это демо, бронь никуда не ушла.`; };

/* Фонарик догоняет указатель. Пока его не трогали, луч сам обходит машину */
let touched = calm, at = [.62, .5], to = [.62, .5], frame = 0;
function step(t) {
  if (!touched) to = [.54 + Math.sin(t / 1700) * .24, .5 + Math.sin(t / 1100) * .08];
  at = at.map((v, i) => v + (to[i] - v) * .12);
  bay.style.setProperty('--x', at[0] * bay.clientWidth + 'px');
  bay.style.setProperty('--y', at[1] * bay.clientHeight + 'px');
  const still = touched && Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]) < .0005;
  frame = still ? 0 : requestAnimationFrame(step);
}
const wake = () => { frame ||= requestAnimationFrame(step); };
bay.addEventListener('pointermove', e => {
  const r = bay.getBoundingClientRect();
  touched = true;
  to = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  if (calm) at = to;
  wake();
});
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) return wake();
  cancelAnimationFrame(frame);
  frame = 0;
}).observe(bay);
