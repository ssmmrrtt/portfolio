import { runPython } from '../python.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = v => Number(v).toLocaleString('ru-RU', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' ₸';
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
let analyze;

$('text').value = `Дата;Описание;Сумма
03.09.2026;Аренда квартиры;-180 000,00
05.09.2026;Netflix;-4 290,00
07.09.2026;MAGNUM Абая;-23 480,50
11.09.2026;ChatGPT Plus;-10 400,00
14.09.2026;Yandex Go;-1 850,00
03.10.2026;Аренда квартиры;-180 000,00
05.10.2026;Netflix;-4 290,00
09.10.2026;Small;-18 920,00
11.10.2026;ChatGPT Plus;-10 400,00
12.10.2026;Зарплата;450 000,00
18.10.2026;Wolt;-7 600,00
18.10.2026;Wolt;-7 600,00
03.11.2026;Аренда квартиры;-180 000,00
05.11.2026;Netflix;-4 790,00
11.11.2026;ChatGPT Plus;-10 400,00
15.11.2026;Кофейня;-2 300,00
21.11.2026;Аптека;-6 740,00`;

function section(title, items) {
  const list = el('ul');
  list.append(...items);
  return [el('h2', title), list];
}
function item(left, right, note) {
  const li = el('li'), line = el('span');
  line.append(left, el('b', right));
  li.append(line);
  if (note) li.append(el('small', note));
  return li;
}

function print(r) {
  const box = $('receipt'), top = el('p', '', 'sumline');
  top.append(el('span', 'Потрачено'), el('span', money(r.total)));
  const parts = [top];
  if (r.groups.length) {
    const max = Number(r.groups[0][1]);
    parts.push(...section('Куда', r.groups.map(([name, sum]) => {
      const li = item(name, money(sum)), bar = el('div', '', 'bar-line');
      bar.style.width = Math.max(1, sum / max * 100) + '%';
      li.append(bar);
      return li;
    })));
  }
  if (r.subscriptions.length) parts.push(...section('Каждый месяц', r.subscriptions.map(s =>
    item(s.name, money(s.amount), `${money(s.year)} в год` + (Number(s.raised) > 0 ? `, подорожало на ${money(s.raised)}` : '')))));
  if (r.duplicates.length) parts.push(...section('Похоже на повтор', r.duplicates.map(d => item(d.name, money(d.amount), `${d.day}, списано раз: ${d.count}`))));
  if (r.errors.length) parts.push(...section('Не удалось прочитать', r.errors.map(e => el('li', e))));
  box.replaceChildren(...parts);
  if (!calm) box.animate({ transform: ['translateY(-100%)', 'none'] }, { duration: 1300, easing: 'steps(26)' });
}

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  $('run').disabled = true;
  try {
    if (!analyze) {
      $('status').textContent = 'Загружаю Python';
      analyze = await runPython('statement.py', `
import json
from statement import analyze
lambda text: json.dumps(analyze(text), ensure_ascii=False, default=str)`);
    }
    const result = JSON.parse(analyze($('text').value));
    print(result);
    $('status').textContent = `Прочитано расходов: ${result.count}. Можно изменить текст и разобрать снова.`;
    if (innerWidth <= 900) $('receipt').scrollIntoView({ block: 'center' });
  } catch (error) {
    console.error(error);
    $('status').textContent = 'Не удалось запустить Python. Проверьте интернет и нажмите ещё раз.';
  }
  $('run').disabled = false;
});

$('file').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 2e6) { $('status').textContent = 'Файл больше 2 МБ. Возьмите выписку за меньший срок.'; return; }
  const bytes = await file.arrayBuffer();
  // Банки до сих пор отдают CSV в Windows-1251
  try { $('text').value = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { $('text').value = new TextDecoder('windows-1251').decode(bytes); }
  e.target.value = '';
  $('form').requestSubmit();
});
