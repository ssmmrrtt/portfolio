import { $, calm } from '../site.js';

const stops = [...document.querySelectorAll('.dive section')], depths = stops.map(s => +s.dataset.depth);
const frames = [...document.querySelectorAll('.water img')], meter = $('meter');
const clamp = v => Math.min(1, Math.max(0, v));

function dive() {
  // t: номер остановки, у центра экрана, дробная часть — путь до следующей
  const t = Math.min(stops.length - 1, Math.max(0, scrollY / stops[0].offsetHeight)), i = Math.min(stops.length - 2, Math.floor(t));
  frames.forEach((img, n) => {
    img.style.opacity = n ? clamp((t - n + .75) / .5) : 1;
    if (!calm) img.style.transform = `scale(${1 + clamp((t - n + 1) / 2) * .16})`;
  });
  meter.value = `${Math.round(depths[i] + (depths[i + 1] - depths[i]) * (t - i))} м`;
  meter.style.top = t / (stops.length - 1) * 100 + '%';
}
addEventListener('scroll', dive, { passive: true });
addEventListener('resize', dive);
dive();
$('up').onclick = () => scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
