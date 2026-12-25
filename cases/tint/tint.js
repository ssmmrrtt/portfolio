import { boot, runPython } from '../python.js';
import { $ } from '../site.js';

const PHOTOS = ['1', '2', '3', '4', '5', '6'].map(n => `${n}.webp`);
let analyze, url = PHOTOS[0], change = 0;

const thumbs = PHOTOS.map((src, i) => {
  const b = document.createElement('button'), img = new Image();
  img.src = src; img.alt = '';
  b.type = 'button'; b.ariaLabel = `Фотография ${i + 1}`;
  b.append(img);
  b.onclick = () => show(src);
  return b;
});
$('pick').prepend(...thumbs);

/** Уменьшаем кадр до 48×48: для палитры этого хватает, а Python считает мгновенно. */
function pixels(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 48, 48);
  ctx.drawImage(img, 0, 0, 48, 48);
  return JSON.stringify([...ctx.getImageData(0, 0, 48, 48).data]);
}

async function show(src) {
  const me = ++change, img = new Image();
  img.src = src;
  try { await img.decode(); } catch {
    if (src.startsWith('blob:')) URL.revokeObjectURL(src);
    $('said').textContent = 'Этот файл не открылся. Нужна картинка: JPG, PNG или WebP.';
    return;
  }
  if (me !== change) return;
  if (url.startsWith('blob:') && url !== src) URL.revokeObjectURL(url);
  url = src;
  $('photo').src = src;
  $('photo').style.setProperty('--at', src === '1.webp' ? '86% 50%' : '50% 62%'); // стул стоит у правого края снимка
  thumbs.forEach((b, i) => b.setAttribute('aria-pressed', PHOTOS[i] === src));
  if (!analyze) return;
  $('said').textContent = '';
  const colors = JSON.parse(analyze(pixels(img)));
  document.body.style.setProperty('--a', colors[0].color);
  document.body.style.setProperty('--ai', colors[0].ink);
  $('bars').replaceChildren(...colors.map(({ color, ink, share }, i) => {
    const b = document.createElement('button'), part = document.createElement('small');
    b.type = 'button';
    b.style.cssText = `background:${color};color:${ink};--i:${i}`;
    part.textContent = `${Math.round(share * 100)}%`;
    b.append(color, part);
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(color); $('said').textContent = `${color} скопирован`; }
      catch { $('said').textContent = `Не удалось скопировать, цвет: ${color}`; }
    };
    return b;
  }));
}
$('file').addEventListener('change', e => { const f = e.target.files[0]; if (f) show(URL.createObjectURL(f)); e.target.value = ''; });
show(url);
analyze = await boot($('said'), () => runPython('tint.py', `
import json
from tint import palette, ink
def _analyze(data):
    v = json.loads(data)
    return json.dumps([{"color": c, "ink": ink(c), "share": s} for c, s in palette(list(zip(v[::4], v[1::4], v[2::4])))])
_analyze`));
show(url);
