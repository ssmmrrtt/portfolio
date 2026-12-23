import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Содержимое */
const cases = {
  bot: { label: ['БОТ', 'ЗАПИСИ'], title: 'Бот записи', text: 'Подбирает свободное время и не допускает двойной записи.', link: ['cases/bot/', 'Попробовать бота'] },
  statement: { label: ['ВЫПИСКА'], title: 'Разбор выписки', text: 'Находит подписки, повторы и главные траты.', link: ['cases/statement/', 'Разобрать выписку'] },
  route: { label: ['МАРШРУТ'], title: 'Маршрут курьера', text: 'Строит короткий путь и успевает к клиентам.', link: ['cases/route/', 'Построить маршрут'] },
  lamp: { label: ['3D', 'СВЕТ'], title: 'Конфигуратор света', text: 'Лампа под интерьер, цена и ссылка на сборку за минуту.', link: ['cases/lamp/', 'Собрать лампу'] },
  tables: { label: ['СТОЛИКИ'], title: 'Бронь столика', text: 'Гость выбирает место прямо на плане зала.', link: ['cases/tables/', 'Выбрать столик'] },
  beat: { label: ['БИТЫ'], title: 'Бит-машина', text: 'Ритм из шестнадцати шагов, звук рождается в браузере.', link: ['cases/beat/', 'Собрать ритм'] },
  dwh: { label: ['1С И', 'SQL'], title: 'Единое хранилище', text: '1С, CRM и Excel сходятся до копейки.', link: ['cases/dwh/', 'Разобрать данные'] },
  sales: { label: ['ПРОДАЖИ'], title: 'Продажи на SQL', text: 'Отчёт, где за каждым графиком виден запрос.', link: ['cases/sales/', 'Открыть отчёт'] },
  stock: { label: ['ЗАПАСЫ'], title: 'Когда заказывать', text: 'Считает день и размер следующей закупки.', link: ['cases/stock/', 'Рассчитать запас'] },
};
const roles = {
  python: { title: 'Python-разработчик', order: ['bot', 'statement', 'route'] },
  web: { title: 'Веб-разработчик', order: ['lamp', 'tables', 'beat'] },
  data: { title: 'Разработчик хранилищ данных', order: ['dwh', 'sales', 'stock'] },
};
const fixed = {
  process: { label: ['ПРОЦЕСС'], title: 'Как я работаю', text: 'Нахожу потерю, делаю короткое решение, проверяю тестами.', link: ['#how-title', 'Подробнее'] },
  about: { label: ['ОБО', 'МНЕ'], title: 'Привет!', text: 'Делаю инструменты для бизнеса: ботов, сайты, данные.' },
  kit: { label: ['СТЕК'], title: 'Мой стек', text: 'Python, SQL, JavaScript, Three.js' },
  hello: { label: ['СВЯЗЬ'], title: 'Поговорим?', text: 'Напишите в чат отклика на HeadHunter.', link: ['#contact', 'Контакты'] },
};
const slotCase = { work: 0, what: 1, archive: 2 };
const content = id => fixed[id] ?? cases[roles[role].order[slotCase[id]]];

let role = new URLSearchParams(location.search).get('role');
if (!Object.hasOwn(roles, role ?? '')) role = 'python';

const list = $('cases'), items = [...list.children];
const roleItems = () => roles[role].order.map(id => items.find(li => li.dataset.case === id));
function showRole() {
  $('headline').textContent = roles[role].title;
  list.replaceChildren(...roleItems());
}
const markRole = () => document.querySelectorAll('[data-role]').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === role));
markRole();
showRole();

const SMOOTH = 'cubic-bezier(.22,1,.36,1)';
let onRole = () => {}, change = 0;
async function switchRole(next) {
  if (next === role) return;
  const me = ++change;
  role = next;
  history.replaceState(null, '', `?role=${role}`);
  markRole();
  onRole();
  if (calm) return showRole();
  // Старое уходит, список плавно меняет высоту, новое появляется по очереди
  const leaving = [$('headline'), ...list.children];
  await Promise.all(leaving.map((e, i) => e.animate({ opacity: 0, transform: 'translateX(-24px)' },
    { duration: 180, delay: i * 25, easing: 'ease-in', fill: 'forwards' }).finished));
  if (me !== change) return; // за это время нажали другую вкладку, она и закончит
  const from = list.offsetHeight;
  showRole();
  [...leaving, ...list.children].forEach(e => e.getAnimations().forEach(a => a.effect?.getTiming().fill === 'forwards' && a.cancel()));
  list.animate({ height: [from + 'px', list.offsetHeight + 'px'] }, { duration: 380, easing: SMOOTH });
  [$('headline'), ...list.children].forEach((e, i) => e.animate(
    { opacity: [0, 1], transform: ['translateX(32px)', 'none'] }, { duration: 480, delay: i * 60, easing: SMOOTH, fill: 'backwards' }));
}
document.querySelectorAll('[data-role]').forEach(b => b.addEventListener('click', () => switchRole(b.dataset.role)));

/* Анимации: кадр рисуется, только когда что-то меняется */
const tweens = new Set();
let dirty = true;
const ease = {
  out: t => 1 - (1 - t) ** 2, out3: t => 1 - (1 - t) ** 3, in: t => t * t,
  inOut: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, line: t => t,
};
function tween(seconds, fn, e = ease.line) {
  if (calm || !seconds) { fn(1); dirty = true; return Promise.resolve(); }
  return new Promise(done => tweens.add({ start: performance.now(), ms: seconds * 1000, fn, e, done }));
}
const wait = s => tween(s, () => {});

const INSIDE = '#1A1D2B', STEEL = '#E4E1DC';
const NAVY = '#1F2E5C', MUSTARD = '#E0A93B', IVORY = '#F2EBDD', SKY = '#8FC3E6';
const SIZE = { std: [252, 104, 104], hero: [430, 158, 140], cube: [142, 96, 112] };
// Контейнеры стоят на буквах: x, высота опоры, поворот вокруг вертикали
const PILE = [
  ['process', IVORY, NAVY, 'std', 218, 0, .1],
  ['kit', SKY, NAVY, 'cube', 196, 104, -.14],
  ['work', NAVY, '#fff', 'hero', 583, 0, -.03],
  ['about', MUSTARD, NAVY, 'cube', 452, 158, .12],
  ['hello', SKY, NAVY, 'std', 664, 158, -.07],
  ['what', NAVY, '#fff', 'std', 948, 0, .08],
  ['archive', MUSTARD, NAVY, 'std', 1222, 0, -.1],
];
const TOP = 262; // высота самой высокой стопки
const ON_TOP = { process: ['kit'], work: ['about', 'hello'] }; // кто на ком стоит
const COLUMNS = [['process', 'kit'], ['work', 'about', 'hello'], ['what'], ['archive']];
const F = 7, T = 4;

async function scene3d() {
  await Promise.all([document.fonts.load('900 40px Unbounded', 'ПРОЕКТЫ'), document.fonts.load('900 40px Unbounded', '3D')]);
  const stage = $('stage'), canvas = $('gl'), card = $('card');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20);
  scene.add(new THREE.AmbientLight('#fff', 2.2), new THREE.HemisphereLight('#fff', '#d27a5e', .22));
  const key = new THREE.DirectionalLight('#fffaf4', .78), fill = new THREE.DirectionalLight('#ffe6d8', .35);
  scene.add(key, key.target, fill, fill.target);
  /* Мягкая тень под контейнером. Её сила зависит от высоты, поэтому она тает и возвращается сама */
  const soft = document.createElement('canvas');
  soft.width = 256; soft.height = 128;
  const sc = soft.getContext('2d');
  sc.filter = 'blur(16px)';
  sc.fillStyle = '#4a1710';
  sc.fillRect(38, 34, 180, 60);
  const softMap = new THREE.CanvasTexture(soft);
  let floorY = -742;

  /* Гофра: одна карта нормалей, повтор каждые 10 единиц */
  const ridge = document.createElement('canvas');
  ridge.width = 64; ridge.height = 4;
  const rc = ridge.getContext('2d');
  for (let i = 0; i < 64; i++) {
    const x = Math.cos(i / 64 * Math.PI * 2) * .62, z = Math.sqrt(1 - x * x);
    rc.fillStyle = `rgb(${(x * .5 + .5) * 255},128,${(z * .5 + .5) * 255})`;
    rc.fillRect(i, 0, 1, 4);
  }
  const cache = new Map();
  function metal(color, length) {
    const id = color + Math.round(length / 10);
    if (!cache.has(id)) {
      const map = new THREE.CanvasTexture(ridge);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.x = Math.round(length / 10);
      cache.set(id, new THREE.MeshStandardMaterial({ color, roughness: .6, normalMap: map, normalScale: new THREE.Vector2(.55, .55) }));
    }
    return cache.get(id);
  }
  const steel = new THREE.MeshStandardMaterial({ color: STEEL, roughness: .38, metalness: .1 });
  const mesh = (geometry, material, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  function paintLabel(b) {
    const [L, H] = b.size, c = b.canvas, ctx = c.getContext('2d'), lines = content(b.id).label;
    c.width = 1024; c.height = Math.round(1024 * (H - 2 * F) / (L - 2 * F));
    ctx.fillStyle = b.ink;
    ctx.textBaseline = 'middle';
    let fs = c.height * (lines.length > 1 ? .33 : .4);
    ctx.font = `900 ${fs}px Unbounded`;
    fs *= Math.min(1, c.width * .84 / Math.max(...lines.map(l => ctx.measureText(l).width)));
    ctx.font = `900 ${fs}px Unbounded`;
    lines.forEach((l, i) => ctx.fillText(l, c.width * .075, c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.08));
    b.texture.needsUpdate = true;
  }

  function container([id, color, ink, size, x, base, yaw]) {
    const [L, H, D] = SIZE[size], g = new THREE.Group();
    const inL = metal(INSIDE, L), inD = metal(INSIDE, D), outL = metal(color, L), outD = metal(color, D);
    mesh(box(L, H, T), [outL, outL, outL, outL, inL, outL], g, 0, 0, -D / 2 + T / 2);
    mesh(box(L, T, D), [outL, outL, outL, inL, outL, outL], g, 0, H / 2 - T / 2);
    mesh(box(L, T, D), [outL, outL, inL, outL, outL, outL], g, 0, -H / 2 + T / 2);
    mesh(box(T, H, D), [inD, outD, outD, outD, outD, outD], g, -L / 2 + T / 2);
    mesh(box(T, H, D), [outD, inD, outD, outD, outD, outD], g, L / 2 - T / 2);
    const bar = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(.88), roughness: .45 });
    const px = L / 2 - F / 2 + .5, py = H / 2 - F / 2 + .5, pz = D / 2 - F / 2 + .5;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      mesh(box(F, H + 1, F), bar, g, a * px, 0, b * pz);
      mesh(box(L + 1, F, F), bar, g, 0, a * py, b * pz);
      mesh(box(F, F, D + 1), bar, g, a * px, b * py);
    }
    const w = L / 2 - F, h = H - 2 * F, rod = new THREE.CylinderGeometry(1.4, 1.4, h * .92, 8);
    const rodMat = new THREE.MeshStandardMaterial({ color: '#d8d3cb', roughness: .4 });
    const doors = [-1, 1].map(side => {
      const pivot = new THREE.Group();
      pivot.position.set(side * w, 0, D / 2 - F / 2);
      mesh(box(w, h, T), metal(color, w), pivot, -side * w / 2);
      for (const k of [.32, .72]) mesh(rod, rodMat, pivot, -side * w * k, 0, -T);
      g.add(pivot);
      return pivot;
    });
    const canvas = document.createElement('canvas'), texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(L - 2 * F, h),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    label.position.z = D / 2 - F / 2 + T / 2 + 2.2;
    g.add(label);
    g.position.set(x, 0, 0);
    g.rotation.y = yaw;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.42, D * 4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: softMap, transparent: true, depthWrite: false }));
    scene.add(shadow);
    const b = { id, ink, size: [L, H, D], g, doors, label, canvas, texture, shadow, base, home: g.position.clone(), homeQ: g.quaternion.clone() };
    g.traverse(o => { o.userData.b = b; });
    scene.add(g);
    paintLabel(b);
    return b;
  }
  const pile = PILE.map(container), byId = Object.fromEntries(pile.map(b => [b.id, b]));

  function shade() {
    for (const { g, shadow, size } of pile) {
      const height = Math.max(0, g.position.y - size[1] / 2 - floorY);
      shadow.position.set(g.position.x, floorY + .5, 6);
      shadow.material.opacity = .62 * Math.max(0, 1 - height / 150) ** 1.5;
      shadow.scale.setScalar(1 + height / 500);
    }
  }

  /* Кран */
  const crane = new THREE.Group(), trolley = new THREE.Group(), spreader = new THREE.Group();
  scene.add(crane, trolley, spreader);
  mesh(new THREE.CylinderGeometry(6.5, 6.5, 9000, 20).rotateZ(Math.PI / 2), steel, crane, 720, 0, -10);
  const bolts = new THREE.InstancedMesh(new THREE.SphereGeometry(2.2, 8, 8), new THREE.MeshStandardMaterial({ color: '#9b968f' }), 140);
  for (let i = 0; i < 140; i++) bolts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(720 + (i - 70) * 72, 0, -3.5));
  crane.add(bolts);
  mesh(new RoundedBoxGeometry(62, 30, 30, 4, 7), steel, trolley, 0, -6, 6);
  for (const x of [-17, 17]) mesh(new THREE.CylinderGeometry(6, 6, 8, 20).rotateX(Math.PI / 2), steel, trolley, x, 10, 10);
  mesh(new RoundedBoxGeometry(22, 16, 20, 3, 4), steel, trolley, 0, -28, 6);
  const cable = mesh(new THREE.CylinderGeometry(2.4, 2.4, 1, 10), new THREE.MeshStandardMaterial({ color: '#d9d6d0' }), scene);
  mesh(new RoundedBoxGeometry(58, 14, 30, 3, 5), steel, spreader, 0, 14);
  mesh(new THREE.CylinderGeometry(7, 7, 8, 16), steel, spreader, 0, 23);
  mesh(new RoundedBoxGeometry(90, 6, 10, 2, 3), steel, spreader, 0, 3);
  let open = null, busy = false, next;
  let railY = -73, hookX = 720, hookY = railY - 160;
  function hook(x, y) {
    hookX = x; hookY = y;
    crane.position.y = trolley.position.y = railY;
    trolley.position.x = x;
    spreader.position.set(x, y, 6);
    const top = railY - 31, bottom = y + 24;
    cable.scale.y = Math.max(1, top - bottom);
    cable.position.set(x, (top + bottom) / 2, 6);
  }

  /* Раскладка: система координат 1440 × 900 */
  let W, H, k, tx, ty, n, portrait, hang;
  const toWorld = (x, y) => new THREE.Vector3((x - tx) / k, (ty - y) / k, 0);
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    portrait = W / H < 1.05;
    n = portrait ? Math.min(1, Math.max(.62, W / 560)) : Math.max(.62, Math.min(W / 1440, H / 900));
    stage.style.setProperty('--n', n);
    const word = $('word'), mc = document.createElement('canvas').getContext('2d');
    word.style.fontSize = '200px';
    const fs = 200 * W * .985 / word.getBoundingClientRect().width;
    mc.font = `900 ${fs}px Unbounded`;
    const m = mc.measureText('ПРОЕКТЫ'), base = 34 * n;
    Object.assign(word.style, { fontSize: fs + 'px', left: W * .002 + 'px', bottom: base - ((fs - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxDescent) + 'px' });
    const wordTop = H - base - m.actualBoundingBoxAscent;
    if (portrait) { k = W / 1330; tx = W / 2 - 720 * k; ty = wordTop - 716 * k; }
    else { k = Math.min(W / 1440, H / 900); tx = (W - 1440 * k) / 2; ty = H - 900 * k; }
    // На узких экранах рельс идёт ниже кнопок и заголовка.
    railY = toWorld(0, W <= 820 ? 200 : Math.max(73 * k, 73 * n)).y;

    floorY = toWorld(0, wordTop).y;
    for (const b of pile) {
      b.home.y = floorY + b.base + b.size[1] / 2;
      if (b !== open && !busy) b.g.position.copy(b.home);
    }
    if (open) for (const id of ON_TOP[open.id] ?? []) byId[id].g.position.y = floorY + byId[id].size[1] / 2;

    const c = toWorld(W / 2, H / 2), dist = H / k / 2 / Math.tan(Math.PI / 18), pitch = 8 * Math.PI / 180;
    Object.assign(camera, { aspect: W / H, near: dist * .3, far: dist * 3 });
    camera.position.set(c.x, c.y + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    camera.lookAt(c);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    key.position.set(c.x - 500, c.y + 1500, 1100); key.target.position.copy(c);
    fill.position.set(c.x + 900, c.y + 200, 900); fill.target.position.copy(c);

    if (portrait) {
      const top = railY - 40, bottom = floorY + TOP + 24, fitW = W * (W < 360 ? .93 : .86) / k;
      hang = { x: c.x, y: (top + bottom) / 2, w: fitW, h: Math.min(.62 * fitW, (top - bottom) * .9) };
    } else {
      const h = Math.max(218 * k, Math.min(170, H * .42)) / k;
      hang = { x: c.x, y: railY - 48 * Math.min(1, h / 218) - h / 2, w: 2.5 * h, h };
    }
    renderer.setSize(W, H, false);
    if (open) { pose(open, 1); placeCard(open); } else hook(portrait ? c.x : 720, railY - 160);
    dirty = true;
  }

  /* Подъём и спуск */
  const level = new THREE.Quaternion(), swing = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const scaleOf = b => Math.min(hang.w / b.size[0], hang.h / b.size[1]);
  const part = (t, from, to) => { const p = Math.min(1, Math.max(0, (t - from) / (to - from))); return p * p * (3 - 2 * p); };
  // Сначала контейнер выезжает вперёд, потом идёт вверх, чтобы не проходить сквозь соседей
  function pose(b, time, angle = 0) {
    const t = part(time, .22, 1), out = part(time, 0, .35);
    b.g.position.set(b.home.x + (hang.x - b.home.x) * t, b.home.y + (hang.y - b.home.y) * t, 150 * out - 80 * t);
    b.g.quaternion.slerpQuaternions(b.homeQ, level, t).premultiply(swing.setFromAxisAngle(Z, angle));
    b.g.scale.setScalar(1 + (scaleOf(b) - 1) * t);
    b.g.updateMatrixWorld();
    const top = b.g.localToWorld(new THREE.Vector3(0, b.size[1] / 2, 0));
    hook(top.x, top.y);
  }
  function doors(b, a) {
    const angle = (portrait ? 98 : 122) * Math.PI / 180 * a;
    b.doors[0].rotation.y = -angle;
    b.doors[1].rotation.y = angle;
    b.label.material.opacity = Math.max(0, 1 - 8 * a);
  }
  // Верхние контейнеры опускаются на буквы, а при возврате опоры подпрыгивают и встают обратно
  const settle = (id, down) => Promise.all((ON_TOP[id] ?? []).map(async (other, i) => {
    const b = byId[other], low = floorY + b.size[1] / 2, high = b.home.y;
    await wait(i * .05);
    if (down) {
      await tween(.34, t => { b.g.position.y = high + (low - high) * t; }, ease.in);
      await tween(.2, t => { b.g.position.y = low + Math.sin(Math.PI * t) * 7; });
    } else {
      await tween(.34, t => { b.g.position.y = low + (high + 26 - low) * t; }, ease.out);
      await tween(.2, t => { b.g.position.y = high + 26 * (1 - t); }, ease.in);
    }
  }));
  function placeCard(b) {
    const [L, h, D] = b.size, s = scaleOf(b), v = new THREE.Vector3();
    const xs = [], ys = [];
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      v.set(hang.x + a * (L / 2 - F) * s, hang.y + c * (h / 2 - F) * s, 70 + (-D / 2 + T) * s).project(camera);
      xs.push((v.x + 1) / 2 * W); ys.push((1 - v.y) / 2 * H);
    }
    const left = Math.min(...xs), top = Math.min(...ys), w = Math.max(...xs) - left, hh = Math.max(...ys) - top;
    Object.assign(card.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: hh + 'px' });
    card.style.setProperty('--c', Math.min(hh / 200, w / 400));
  }
  function fillCard(b) {
    const { title, text, link } = content(b.id), h = document.createElement('h2'), p = document.createElement('p');
    h.textContent = title; p.textContent = text;
    card.replaceChildren(h, p);
    if (link) {
      const a = document.createElement('a');
      [a.href, a.textContent] = link;
      card.append(a);
    }
    card.hidden = false;
  }

  async function lift(b) {
    stage.classList.add('open');
    const at = b.g.localToWorld(new THREE.Vector3(0, b.size[1] / 2, 0)), x0 = hookX, y0 = hookY;
    await tween(.22 + Math.abs(at.x - x0) / 2600, t => hook(x0 + (at.x - x0) * t, y0), ease.inOut);
    await tween(.36, t => hook(at.x, y0 + (at.y - y0) * t), ease.out);
    await wait(.08);
    const settled = wait(.3).then(() => settle(b.id, true));
    await tween(1, t => pose(b, t));
    open = b;
    tween(.7, t => open === b && pose(b, 1, calm ? 0 : .03 * Math.sin(3 * Math.PI * t) * (1 - t)));
    await tween(.42, t => doors(b, t), ease.out3);
    placeCard(b);
    fillCard(b);
    await settled;
  }
  async function lower() {
    const b = open;
    open = null;
    if (!calm) await card.animate({ opacity: 0 }, { duration: 140 }).finished;
    card.hidden = true;
    await tween(.24, t => doors(b, 1 - t), ease.in);
    const risen = wait(.42).then(() => settle(b.id, false));
    await tween(.95, t => pose(b, 1 - t));
    const y = hookY;
    await Promise.all([risen, tween(.3, t => hook(hookX, y + (railY - 160 - y) * t), ease.out)]);
  }
  async function pick(b) {
    next = b;
    if (busy) return;
    busy = true;
    while (next !== undefined) {
      const target = next;
      next = undefined;
      const again = target === open;
      if (open) await lower();
      if (target && !again) await lift(target);
      else stage.classList.remove('open');
    }
    busy = false;
  }

  const ray = new THREE.Raycaster();
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), camera);
    return ray.intersectObjects(pile.map(b => b.g), true)[0]?.object.userData.b;
  }
  canvas.addEventListener('click', e => { const b = hit(e); if (b || open) pick(b ?? null); });
  canvas.addEventListener('pointermove', e => { canvas.style.cursor = hit(e) ? 'pointer' : ''; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) pick(null); });
  const names = () => $('menu').replaceChildren(...pile.map(b => {
    const button = document.createElement('button');
    button.textContent = content(b.id).title;
    button.onclick = async () => { await pick(b); card.querySelector('a')?.focus(); };
    return button;
  }));
  names();
  // Смена вкладки: стопки по очереди подпрыгивают, надписи меняются в верхней точке
  onRole = async () => {
    names();
    if (open) fillCard(open);
    const hop = !open && !busy;
    if (hop) busy = true;
    await Promise.all(COLUMNS.map(async (ids, i) => {
      const column = ids.map(id => byId[id]);
      await wait(i * .07);
      const move = t => { if (hop) for (const b of column) b.g.position.y = b.home.y + 46 * t; };
      const fade = t => { for (const b of column) if (b.id in slotCase && b !== open) b.label.material.opacity = t; };
      await tween(.2, t => { move(t); fade(1 - t); }, ease.out);
      column.forEach(paintLabel);
      await tween(.24, t => { move(1 - t); fade(t); }, ease.in);
      await tween(.16, t => move(Math.sin(Math.PI * t) * .1));
    }));
    if (!hop) return;
    busy = false;
    if (next !== undefined) pick(next);
  };

  new ResizeObserver(layout).observe(stage);
  renderer.setAnimationLoop(now => {
    for (const t of tweens) {
      const p = Math.min(1, Math.max(0, (now - t.start) / t.ms));
      t.fn(t.e(p));
      dirty = true;
      if (p === 1) { tweens.delete(t); t.done(); }
    }
    if (dirty) { dirty = false; shade(); renderer.render(scene, camera); }
  });
}

scene3d().catch(error => {
  // Без WebGL остаются заголовок и список проектов ниже.
  console.warn('3D недоступно:', error.message);
  document.documentElement.classList.add('no-gl');
  $('hint').textContent = 'Проекты ниже на странице';
});
