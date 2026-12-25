import { $, calm, dayName, inDays } from '../site.js';

/* Вход в огонь: буква «Г» растёт, пока её стойка не закроет экран */
const blaze = $('blaze'), mask = $('mask');
function aim() {
  mask.style.transform = 'none';
  const r = $('stem').getBoundingClientRect(), v = mask.getBoundingClientRect();
  mask.style.transformOrigin = `${r.left - v.left + r.width * .12}px ${r.top - v.top + r.height * .55}px`;
  scroll();
}
function scroll() {
  const p = Math.min(1, Math.max(0, scrollY / (blaze.offsetHeight - innerHeight))), zoom = Math.min(1, p / .7);
  mask.style.transform = `scale(${1 + 44 * zoom ** 3})`;
  mask.style.opacity = 1 - Math.max(0, (zoom - .85) / .15);
  mask.style.visibility = zoom === 1 ? 'hidden' : '';
  $('cue').style.opacity = 1 - Math.min(1, p * 6);
  $('claim').style.opacity = Math.max(0, (p - .62) / .2);
  $('claim').style.visibility = p < .62 ? 'hidden' : ''; // невидимая кнопка не должна ловить фокус
}
if (!calm) {
  document.fonts.load('400 40px "Dela Gothic One"', 'УГЛИ').then(aim);
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', aim);
  sparks();
}

function sparks() {
  const canvas = $('sparks'), ctx = canvas.getContext('2d');
  const born = first => ({ x: Math.random(), y: first ? Math.random() : 1.02, v: .0012 + Math.random() * .0028, size: .8 + Math.random() * 2.4, phase: Math.random() * 6 });
  const list = Array.from({ length: 70 }, () => born(true));
  let frame = 0;
  function draw(t) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    list.forEach((s, i) => {
      s.y -= s.v;
      if (s.y < -.02) s = list[i] = born();
      ctx.globalAlpha = Math.min(1, s.y * 1.3) * (.6 + .4 * Math.sin(t / 140 + s.phase));
      ctx.fillStyle = s.size > 2 ? '#FFD27A' : '#FF8A3C';
      ctx.beginPath();
      ctx.arc((s.x + Math.sin(t / 900 + s.phase) * .015) * w, s.y * h, s.size, 0, 7);
      ctx.fill();
    });
    frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(() => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }).observe(canvas);
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    if (e.isIntersecting) frame = requestAnimationFrame(draw);
  }).observe(canvas);
}

/* Бронь */
$('day').min = inDays(0); $('day').max = inDays(60); $('day').value = inDays(1);
for (let h = 18; h <= 22; h++) for (const m of ['00', '30']) $('time').add(new Option(`${h}:${m}`));
$('time').value = '19:00';
for (let n = 1; n <= 8; n++) $('guests').add(new Option(n));
$('guests').value = 2;
$('form').addEventListener('submit', e => {
  e.preventDefault();
  $('done').textContent = `Ждём вас ${dayName($('day').value)} в ${$('time').value}, гостей: ${$('guests').value}. Это демо, бронь никуда не отправлена.`;
});
