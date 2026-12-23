import * as THREE from 'three';
import { COLORS, LIMITS, SHAPES, parse, price, serialize } from './price.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = v => v.toLocaleString('ru-RU') + ' ₸';
const form = $('form');
let config = parse(location.hash), lit = true, show = () => {};

/* Форма */
function radios(box, name, items, colored) {
  for (const [key, [title, value]] of Object.entries(items)) {
    const label = document.createElement('label'), input = document.createElement('input');
    Object.assign(input, { type: 'radio', name, value: key, ariaLabel: title });
    if (colored) { label.style.setProperty('--c', value); label.title = title; }
    label.append(input, colored ? '' : title);
    box.append(label);
  }
}
radios($('shapes'), 'shape', SHAPES);
radios($('colors'), 'color', COLORS, true);
for (const [key, [min, max, step]] of Object.entries(LIMITS)) Object.assign(form.elements[key], { min, max, step });

function render() {
  for (const [key, value] of Object.entries(config)) form.elements[key].value = value;
  $('size-out').textContent = config.size + ' см';
  $('cord-out').textContent = config.cord + ' см';
  $('count-out').textContent = config.count + ' шт.';
  const p = price(config);
  $('total').textContent = money(p.total);
  $('detail').textContent = config.count === 1 ? COLORS[config.color][0] + ', ' + SHAPES[config.shape][0].toLowerCase()
    : p.discount ? `Скидка 10%: ${money(p.discount)}` : `${money(p.one)} за штуку, от трёх скидка 10%`;
  show();
}
form.addEventListener('input', () => {
  const f = new FormData(form);
  config = parse(new URLSearchParams(f).toString());
  history.replaceState(null, '', '#' + serialize(config));
  $('said').textContent = '';
  render();
});
form.addEventListener('submit', e => e.preventDefault());
addEventListener('hashchange', () => { config = parse(location.hash); render(); });
$('light').addEventListener('click', () => { lit = !lit; $('light').setAttribute('aria-pressed', lit); show(); });
$('share').addEventListener('click', async () => {
  history.replaceState(null, '', '#' + serialize(config));
  try {
    await navigator.clipboard.writeText(location.href);
    $('said').textContent = 'Ссылка скопирована';
  } catch {
    $('said').textContent = 'Скопируйте ссылку из адресной строки';
  }
});

/* 3D: единица сцены равна сантиметру */
const PROFILE = { // радиус и высота от нижнего края, доли радиуса
  dome: [[1, 0], [.99, .16], [.94, .34], [.84, .52], [.69, .68], [.5, .8], [.28, .88], [.1, .91]],
  cone: [[1, 0], [.8, .32], [.6, .64], [.4, .96], [.2, 1.24], [.1, 1.3]],
  globe: Array.from({ length: 22 }, (_, i) => { const a = -1.05 + i * .122; return [Math.max(.1, Math.cos(a)), Math.sin(a) + Math.sin(1.05)]; }),
};
function scene3d() {
  const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 10, 3000), lamps = new THREE.Group();
  const sky = new THREE.HemisphereLight('#fff8f0', '#b59f92', 2.4), sun = new THREE.DirectionalLight('#fff', 2.2);
  sun.position.set(-200, 260, 320);
  scene.add(sky, sun, lamps);
  const shade = new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.FrontSide });
  const inner = new THREE.MeshStandardMaterial({ color: '#fff3df', roughness: .8, side: THREE.BackSide, emissive: '#ffb95e' });
  const metal = new THREE.MeshStandardMaterial({ color: '#8d7a6d', roughness: .35, metalness: .5 });
  const glow = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd08a' });
  const target = new THREE.Color();
  let swing = 0, built = '', dirty = true, visible = true;

  function build() {
    const { shape, size, cord, count } = config, key = [shape, size, cord, count].join();
    target.set(COLORS[config.color][1]);
    if (key === built) return;
    if (built && !calm) swing = Math.min(.09, swing + .03);
    built = key;
    lamps.traverse(o => o.geometry?.dispose());
    lamps.clear();
    const r = size / 2, points = new THREE.SplineCurve(PROFILE[shape].map(([x, y]) => new THREE.Vector2(x * r, y * r))).getPoints(48);
    const geometry = new THREE.LatheGeometry(points, 72), height = points.at(-1).y;
    for (let i = 0; i < count; i++) {
      const lamp = new THREE.Group(), body = new THREE.Group();
      const drop = cord + [0, 26, -18, 14, -30, 34][i]; // соседние лампы висят на разной высоте
      body.position.y = -drop - height;
      body.add(new THREE.Mesh(geometry, shade), new THREE.Mesh(geometry, inner));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(r * .24, 24, 16), glow);
      bulb.position.y = height * .42;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.2, r * .13, 7, 24), metal);
      cap.position.y = height + 2.5;
      body.add(bulb, cap);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, drop + 200, 8), metal);
      wire.position.y = -drop / 2 + 100;
      lamp.add(body, wire);
      lamp.position.set((i - (count - 1) / 2) * size * 1.12, 0, (i % 2) * -30);
      lamp.userData.phase = i * .9;
      lamps.add(lamp);
    }
    frame();
  }
  function frame() {
    const w = canvas.clientWidth, h = canvas.clientHeight, wide = innerWidth > 820;
    const { size, cord, count } = config;
    const share = wide ? .62 : 1; // справа место занимает панель
    const spanX = Math.max(size * 1.12 * count + 20, 100), spanY = 175;
    const dist = Math.max(spanY / 2, spanX / 2 / (w * share / h)) / Math.tan(12 * Math.PI / 180) * 1.05;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, wide ? w * (1 - share) / 2 : 0, 0, w, h);
    // Верх кадра всегда ниже потолка, поэтому шнуры уходят за край.
    const top = Math.tan(12 * Math.PI / 180) * dist;
    camera.position.set(0, -top - cord * (wide ? .5 : .3), dist);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    dirty = true;
  }
  show = () => {
    build();
    const on = lit ? 1 : 0;
    inner.emissiveIntensity = .85 * on;
    glow.emissiveIntensity = 2.4 * on;
    dirty = true;
  };
  new ResizeObserver(frame).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  shade.color.set(COLORS[config.color][1]);
  let last = 0;
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (!visible) return;
    if (swing > .0005) {
      swing *= Math.exp(-dt * .9);
      for (const l of lamps.children) l.rotation.z = Math.sin(now / 420 - l.userData.phase) * swing;
      dirty = true;
    }
    if (!shade.color.equals(target)) {
      shade.color.lerp(target, calm ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.hypot(shade.color.r - target.r, shade.color.g - target.g, shade.color.b - target.b) < .004) shade.color.copy(target);
      dirty = true;
    }
    if (dirty) { dirty = false; renderer.render(scene, camera); }
  });
  // Лампу можно качнуть рукой
  if (!calm) canvas.addEventListener('pointerdown', () => { swing = .1; });
}
try { scene3d(); } catch (error) { console.warn('3D недоступно:', error.message); $('view').hidden = true; }
render();
