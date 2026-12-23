import { runPython } from '../python.js';

const chat = document.getElementById('chat'), start = document.getElementById('start');
const run = document.getElementById('run'), status = document.getElementById('status');
const history = { 1: [], 2: [] }; // у каждого клиента своя переписка
let user = 1, handle;

function draw() {
  chat.replaceChildren();
  history[user].forEach((m, i, all) => {
    const bubble = document.createElement('div');
    bubble.className = m.me ? 'msg me' : 'msg';
    bubble.textContent = m.text;
    chat.append(bubble);
    if (m.me || i !== all.length - 1) return;
    const keys = document.createElement('div');
    keys.className = 'keys';
    for (const row of m.buttons) {
      const line = document.createElement('div');
      for (const [text, data] of row) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.onclick = () => { history[user].push({ me: true, text }); ask(data); };
        line.append(b);
      }
      keys.append(line);
    }
    chat.append(keys);
  });
  chat.scrollTop = chat.scrollHeight;
}

function ask(data) {
  history[user].push(JSON.parse(handle(user, data)));
  draw();
  if (document.activeElement === document.body) chat.focus({ preventScroll: true });
}

history[1].push({ text: 'Здесь отвечает настоящий код бота. Запустите его кнопкой ниже.', buttons: [] });
history[2].push({ text: 'Сначала запустите бота.', buttons: [] });
draw();

document.querySelectorAll('[data-user]').forEach(b => b.addEventListener('click', () => {
  user = +b.dataset.user;
  document.querySelectorAll('[data-user]').forEach(x => x.setAttribute('aria-pressed', x === b));
  draw();
}));

run.addEventListener('click', async () => {
  run.disabled = true;
  try {
    status.textContent = 'Загружаю Python';
    handle = await runPython('booking.py', `
import json, sqlite3
from dataclasses import asdict
from booking import Bot
_bot = Bot(sqlite3.connect(":memory:"))
lambda user, data: json.dumps(asdict(_bot.handle(user, data)), ensure_ascii=False)`, ['sqlite3']);
    start.hidden = true;
    for (const id of [1, 2]) history[id] = [{ me: true, text: '/start' }, JSON.parse(handle(id, 'start'))];
    draw();
    chat.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    status.textContent = 'Не удалось загрузить Python. Проверьте интернет и попробуйте ещё раз.';
    run.disabled = false;
  }
});
