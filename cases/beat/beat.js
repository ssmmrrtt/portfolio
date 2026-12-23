import { PRESETS, STEPS, TRACKS, decode, encode } from './pattern.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let song = decode(location.hash.slice(1)) ?? decode(PRESETS['Хаус']);
const cells = [];

/* Сетка */
TRACKS.forEach((name, r) => {
  const row = document.createElement('div');
  row.className = 'row';
  row.append(Object.assign(document.createElement('span'), { textContent: name }));
  cells.push(Array.from({ length: STEPS }, (_, c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'step';
    b.ariaLabel = `${name}, шаг ${c + 1}`;
    b.tabIndex = r || c ? -1 : 0; // по сетке ходят стрелками, клавиша Tab проходит её за один шаг
    b.onclick = () => { song.grid[r][c] ^= 1; if (song.grid[r][c] && !playing) hit(r, audio().currentTime, c); save(); };
    b.onfocus = () => { cells.flat().forEach(x => { x.tabIndex = -1; }); b.tabIndex = 0; };
    b.onkeydown = e => {
      const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      cells[(r + d[0] + TRACKS.length) % TRACKS.length][(c + d[1] + STEPS) % STEPS].focus();
    };
    row.append(b);
    return b;
  }));
  $('grid').append(row);
});
function render() {
  cells.forEach((row, r) => row.forEach((b, c) => b.setAttribute('aria-pressed', !!song.grid[r][c])));
  $('bpm').value = song.bpm;
  $('bpm-out').textContent = song.bpm;
}
function save() { history.replaceState(null, '', '#' + encode(song)); $('said').textContent = ''; render(); }

/* Звук */
let ctx, out, noise;
function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
function fade(at, volume, seconds) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, at);
  g.gain.exponentialRampToValueAtTime(.001, at + seconds);
  g.connect(out);
  return g;
}
function tone(at, type, from, to, volume, seconds) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + seconds * .5);
  o.connect(fade(at, volume, seconds));
  o.start(at); o.stop(at + seconds);
}
function hiss(at, filter, frequency, volume, seconds) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise;
  f.type = filter; f.frequency.value = frequency;
  s.connect(f).connect(fade(at, volume, seconds));
  s.start(at); s.stop(at + seconds);
}
const BASS = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49];
const VOICES = [
  at => tone(at, 'sine', 160, 42, 1, .42),
  at => { hiss(at, 'highpass', 1400, .5, .18); tone(at, 'triangle', 220, 140, .5, .12); },
  at => { for (const d of [0, .012, .026]) hiss(at + d, 'bandpass', 1500, .7, .13); },
  at => hiss(at, 'highpass', 8000, .28, .06),
  (at, step) => tone(at, 'sawtooth', BASS[step >> 1], BASS[step >> 1], .26, .24),
];
const hit = (track, at, step) => VOICES[track](at, step);

/* Расписание: ноты ставятся на 0,1 с вперёд, дрожание таймера не слышно */
let playing = false, timer, step = 0, nextAt = 0, queue = [];
function schedule() {
  while (nextAt < ctx.currentTime + .1) {
    song.grid.forEach((row, r) => { if (row[step]) hit(r, nextAt, step); });
    queue.push([nextAt, step]);
    nextAt += 15 / song.bpm;
    step = (step + 1) % STEPS;
  }
}
function light() {
  if (!playing) return;
  let now;
  while (queue.length && queue[0][0] <= ctx.currentTime) now = queue.shift()[1];
  if (now !== undefined) cells.forEach((row, r) => row.forEach((b, c) => {
    b.classList.toggle('now', c === now);
    if (c === now && song.grid[r][c] && !calm) b.animate({ transform: ['scale(1.16)', 'none'] }, { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
  }));
  requestAnimationFrame(light);
}
function toggle() {
  playing = !playing;
  clearInterval(timer);
  $('play').setAttribute('aria-pressed', playing);
  $('play').querySelector('span').textContent = playing ? 'Стоп' : 'Играть';
  if (!playing) { cells.flat().forEach(b => b.classList.remove('now')); return; }
  audio();
  step = 0; queue = []; nextAt = ctx.currentTime + .05;
  schedule();
  timer = setInterval(schedule, 25);
  requestAnimationFrame(light);
}

$('play').addEventListener('click', toggle);
addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.target.closest('a, .acts button')) return;
  e.preventDefault();
  if (!e.repeat) toggle();
});
addEventListener('keyup', e => { if (e.code === 'Space' && e.target.closest('#play, .step')) e.preventDefault(); });
// Фоновая вкладка замедляет таймер, поэтому музыку останавливаем
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) toggle(); });
$('bpm').addEventListener('input', e => { song.bpm = +e.target.value; save(); });
for (const [name, code] of Object.entries(PRESETS)) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
  b.onclick = () => { song = decode(code); save(); };
  $('presets').append(b);
}
$('clear').addEventListener('click', () => { song.grid = song.grid.map(r => r.map(() => 0)); save(); });
$('share').addEventListener('click', async () => {
  save();
  try { await navigator.clipboard.writeText(location.href); $('said').textContent = 'Ссылка скопирована'; }
  catch { $('said').textContent = 'Скопируйте ссылку из адресной строки'; }
});
addEventListener('hashchange', () => { song = decode(location.hash.slice(1)) ?? song; render(); });
render();
