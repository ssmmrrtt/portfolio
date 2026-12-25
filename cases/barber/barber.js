import { boot, runPython } from '../python.js';
import { $, calm } from '../site.js';

/* Проход с улицы к креслу: 91 кадр, прокрутка выбирает нужный */
const LAST = 90, film = $('film').getContext('2d'), frames = [];
const play = v => { if (!calm) v.play().catch(() => {}); }; // запрет автозапуска не страшен, остаётся обложка
let drawn = -1;
function walk() {
  const r = $('walk').getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight) / .86));
  const want = Math.round(p * LAST);
  let n = want;
  while (n > 0 && !frames[n]) n--; // нужный кадр ещё грузится: ближайший готовый
  if (frames[n] && n !== drawn) { film.drawImage(frames[n], 0, 0, 1440, 810); drawn = n; }
  $('word').style.cssText = `transform:translateY(${p * 130}%);opacity:${1 - p * 2.2}`;
  $('cue').style.opacity = 1 - p * 12;
  const there = calm || p >= .995;
  if ($('ready').classList.toggle('on', there)) play($('chair')); else $('chair').pause();
  $('chair').style.opacity = there ? 1 : 0;
}
async function loadFrames() {
  // Сначала каждый восьмой кадр, потом промежутки: листать можно почти сразу
  const order = [8, 4, 2, 1].flatMap(step => Array.from({ length: LAST / step + 1 | 0 }, (_, i) => i * step));
  const queue = [...new Set([0, LAST, ...order])];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const n = queue.shift(), img = new Image();
      img.src = `walk/${n}.webp`;
      try { await img.decode(); frames[n] = img; walk(); } catch { /* пропавший кадр заменит соседний */ }
    }
  }));
}
if (!calm) { loadFrames(); addEventListener('scroll', walk, { passive: true }); }
walk();
new IntersectionObserver(([e]) => e.isIntersecting ? play($('razor')) : $('razor').pause()).observe($('razor'));

/* Чек выезжает из щели, как из кассы */
function print(text) {
  $('done').textContent = text;
  if (!calm && text) $('done').animate({ transform: ['translateY(-101%)', 'none'] }, { duration: 900, easing: 'steps(14)' });
}

const ME = 1, HINT = 'Выберите время,\nи касса напечатает чек.';
let handle, day, slot;
const picked = name => $('form').elements[name].value;
// Ответ бота: текст и кнопки. На сайте те же кнопки становятся днями и временем
const ask = data => { const r = JSON.parse(handle(ME, data)); return { text: r.text, buttons: r.buttons.flat().map(([text, data]) => ({ text, data })) }; };
const chips = (box, list, current, pick) => $(box).replaceChildren(...list.map(({ text, data }) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: () => pick(data) });
  b.setAttribute('aria-pressed', data === current);
  return b;
}));

function days() {
  const list = ask(`master:${picked('job')}:${picked('master')}`).buttons.filter(b => b.data.startsWith('day:'));
  const date = day?.split(':')[3];
  day = (list.find(b => b.data.endsWith(date)) ?? list[0])?.data;
  chips('days', list, day, data => { day = data; days(); });
  times();
}
function times(keep) {
  const list = day ? ask(day).buttons.filter(b => b.data.startsWith('time:')) : [];
  slot = list.some(b => b.data === keep) ? keep : undefined;
  chips('times', list, slot, times);
  if (!list.length) $('times').textContent = 'Всё занято. Выберите другой день или мастера.';
  $('send').disabled = !slot;
  if (keep) print(ask(slot).text);
}

handle = await boot($('done'), () => runPython('../bot/booking.py', `
import json, sqlite3
from dataclasses import asdict
from booking import Bot, DAYS_AHEAD
_bot = Bot(sqlite3.connect(":memory:"))
# Чужие записи, чтобы расписание выглядело живым
for _day in range(DAYS_AHEAD):
    for _master, _shift in (("oleg", 0), ("timur", 3)):
        _date = (_bot.now().date() + __import__("datetime").timedelta(days=_day)).isoformat()
        for _clock in ("1030", "1300", "1530", "1800")[(_day + _shift) % 2:]:
            _bot.handle(2, f"ok:cut:{_master}:{_date}:{_clock}")
lambda user, data: json.dumps(asdict(_bot.handle(user, data)), ensure_ascii=False)`, ['sqlite3']));
days();
print(HINT);
$('form').addEventListener('change', () => { print(HINT); days(); });
$('form').addEventListener('submit', e => {
  e.preventDefault();
  if (!slot) return;
  const text = ask(slot.replace('time:', 'ok:')).text;
  times();
  print(`${text}\n\nЭто демо, салон вымышлен.`);
});
