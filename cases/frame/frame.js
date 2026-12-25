import * as THREE from 'three';
import { $, calm } from '../site.js';

const SHOTS = [
  'Дом на краю', 'Клавиши', 'Красный угол', 'Две стены',
  'Гофра', 'Абрикосовый дом', 'Диагональ', 'Стена в красках',
  'Шпиль на закате', 'Переход', 'Сквозь балки', 'Красный и белый',
];
const canvas = $('gl'), globe = $('globe');
function open(n) {
  $('big').src = `${n + 1}.webp`;
  $('big').alt = $('who').textContent = SHOTS[n];
  $('view').showModal();
}

function planet() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // снимки выводятся как есть
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .01, 20), ball = new THREE.Group(), loader = new THREE.TextureLoader(), inside = { value: 0 };
  scene.add(ball);
  const materials = SHOTS.map((_, n) => {
    const uniforms = { map: { value: null }, fit: { value: new THREE.Vector2(1, 1) }, inside, up: { value: 0 } };
    uniforms.map.value = loader.load(`${n + 1}.webp`, t => {
      const k = t.image.width / t.image.height / .84; // плитка чуть выше квадрата, снимок обрезается по центру
      uniforms.fit.value.set(Math.min(1, 1 / k), Math.min(1, k));
    });
    return new THREE.ShaderMaterial({
      uniforms, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
      // изнутри снимок отражён, поэтому разворачиваем его обратно
      fragmentShader: 'uniform sampler2D map;uniform vec2 fit;uniform float inside;varying vec2 u;varying float d;void main(){vec2 t=u;if(!gl_FrontFacing)t.x=1.-t.x;vec3 c=texture2D(map,(t-.5)*fit+.5).rgb;float back=gl_FrontFacing?1.:mix(.34,1.,inside);gl_FragColor=vec4(mix(vec3(.93),c,back),1.);}',
    });
  });
  const tiles = [], ROWS = 7, tall = Math.PI / (ROWS + 1.1);
  for (let r = 0; r < ROWS; r++) {
    const lat = (r + .5) / ROWS * (Math.PI - .5) + .25, count = Math.max(4, Math.round(Math.PI * 2 * Math.sin(lat) / (tall * .84)));
    for (let i = 0; i < count; i++) {
      const wide = Math.PI * 2 / count, n = (i * 5 + r * 3) % SHOTS.length;
      const tile = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 10, i * wide + r * .4 + wide * .035, wide * .93, lat - tall * .465, tall * .93), materials[n]);
      tile.userData.n = n;
      ball.add(tile); tiles.push(tile);
    }
  }
  let ry = 0, rx = .25, vy = .0022, vx = 0, k = 0, goal = 0, held = null, moved = 0, raf = 0, size = '';
  const home = calm ? 0 : .0022, ray = new THREE.Raycaster(), at = new THREE.Vector2();
  const hit = e => { const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(at, camera); return ray.intersectObjects(tiles)[0]?.object.userData.n; };
  function frame() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (size !== w + 'x' + h) { size = w + 'x' + h; renderer.setSize(w, h, false); camera.aspect = w / h; }
    k = calm ? goal : k + (goal - k) * .045;
    if (!held) { ry += vy; rx += vx; vy += ((goal ? -home * .6 : home) - vy) * .04; vx *= .94; }
    rx = Math.min(1.15, Math.max(-1.15, rx));
    ball.rotation.set(rx, ry, 0);
    inside.value = k;
    camera.fov = 40 + k * 34;
    camera.position.z = (w < h ? 3.2 * Math.min(1.75, h / w) : 3.25) * (1 - k) + .001;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', e => { if (e.button) return; held = [e.clientX, e.clientY]; moved = 0; });
  addEventListener('pointermove', e => {
    if (!held) return;
    // внутри тянем стену за собой, снаружи шар: направление разное
    const s = (k > .5 ? -.0024 : .0052), dx = e.clientX - held[0], dy = e.clientY - held[1];
    vy = dx * s; vx = e.pointerType === 'touch' ? 0 : dy * s;
    ry += vy; rx += vx; moved += Math.abs(dx) + Math.abs(dy);
    held = [e.clientX, e.clientY];
    canvas.classList.toggle('drag', moved > 6);
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { held = null; canvas.classList.remove('drag'); });
  canvas.addEventListener('click', e => { const n = moved < 6 ? hit(e) : undefined; if (n !== undefined) open(n); });
  canvas.addEventListener('keydown', e => {
    const d = { ArrowLeft: [0, -.03], ArrowRight: [0, .03], ArrowUp: [-.03, 0], ArrowDown: [.03, 0] }[e.key];
    if (d) { e.preventDefault(); vx += d[0]; vy += d[1]; }
  });
  $('dive').onclick = () => {
    goal = 1 - goal;
    globe.classList.toggle('in', !!goal);
    $('dive').setAttribute('aria-pressed', !!goal);
    $('dive').textContent = goal ? 'Выйти наружу' : 'Влететь внутрь';
    $('hint').textContent = goal ? 'Вы внутри. Оглядитесь' : 'Крутите планету. Нажмите на кадр, чтобы открыть';
  };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe(globe);
}
try { planet(); } catch (error) { console.warn(error); document.documentElement.classList.add('flat'); }

$('close').onclick = () => $('view').close();
$('view').addEventListener('click', e => { if (e.target === $('view')) $('view').close(); });
$('list').append(...SHOTS.map((title, n) => {
  const li = document.createElement('li'), b = document.createElement('button'), img = new Image();
  Object.assign(img, { src: `${n + 1}.webp`, alt: '', loading: 'lazy' });
  b.type = 'button'; b.append(img, title); b.onclick = () => open(n);
  li.append(b);
  return li;
}));
