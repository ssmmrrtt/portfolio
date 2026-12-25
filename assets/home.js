import * as THREE from 'three';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const roles = {
  sites: { title: 'Frontend-разработчик', order: ['cafe', 'grill', 'peak', 'flowers'] },
  python: { title: 'Python-разработчик', order: ['barber', 'nomad', 'tint'] },
  web: { title: 'Веб-разработчик', order: ['garage', 'depth', 'frame'] },
  data: { title: 'Аналитик данных', order: ['homes', 'bake', 'season'] },
};
// Чей снимок в какой клетке атласа assets/well.webp
const WELL = ['cafe', 'grill', 'peak', 'flowers', 'barber', 'nomad', 'tint', 'garage', 'depth', 'frame'].flatMap(c => [c, c, c, c])
  .concat('season', 'season', 'homes', 'homes', 'homes', 'bake', 'bake', 'bake');

let role = new URLSearchParams(location.search).get('role');
if (!Object.hasOwn(roles, role ?? '')) role = 'sites';

/* Тексты проектов живут в списке ниже, полёт берёт их оттуда */
const list = $('cases'), track = $('track'), cap = $('cap');
const work = Object.fromEntries([...list.children].map(li => [li.dataset.case, {
  li, title: li.querySelector('h3').textContent, text: li.querySelector('p').textContent, href: li.querySelector('a').href,
}]));
let stops = [], onRole = () => {};

function showRole() {
  const { title, order } = roles[role];
  $('headline').replaceChildren(...title.split('-').map((part, i, all) => Object.assign(document.createElement('span'), { textContent: part + (i < all.length - 1 ? '-' : '') })));
  document.querySelectorAll('[data-role]').forEach(b => b.setAttribute('aria-pressed', b.dataset.role === role));
  list.prepend(...order.map(id => work[id].li));
  stops = order.map(id => work[id]);
  track.style.setProperty('--stops', stops.length);
  onRole();
}
showRole();
document.querySelectorAll('[data-role]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.role === role) return;
  role = b.dataset.role;
  history.replaceState(null, '', `?role=${role}`);
  showRole();
  scrollTo({ top: 0, behavior: 'instant' });
  if (!calm) [...$('headline').children].forEach((s, i) => s.animate({ transform: ['translateY(105%)', 'none'] }, { duration: 900, delay: i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
}));

/* Колодец из фотографий */
const RADIUS = 5.4, PER_RING = 13, STEP = 1.75, FIRST = -34, GAP = 17, VIEW = 4.6;
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function dive() {
  const canvas = $('gl'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Снимки уже в sRGB и выводятся как есть, пересчёт цвета не нужен
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .05, 170), loader = new THREE.TextureLoader();
  scene.background = new THREE.Color('#07080a');

  const rings = 66, count = rings * PER_RING, geo = new THREE.PlaneGeometry(1, .625);
  const cell = new Float32Array(count), seed = new Float32Array(count), hot = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  const uniforms = { map: { value: null }, dim: { value: 1 }, time: { value: 0 }, end: { value: 0 } };
  const wall = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `attribute float cell,seed,hot;varying vec2 vUv,vAt;varying float vFar,vZ,vHot,vSeed;
      void main(){vUv=uv;vHot=hot;vSeed=seed;vAt=vec2(mod(cell,8.),5.-floor(cell/8.));
      vec3 p=position*(1.+hot*.16);p.z+=hot*.9;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vZ=w.z;vec4 v=viewMatrix*w;vFar=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform sampler2D map;uniform float dim,time,end;varying vec2 vUv,vAt;varying float vFar,vZ,vHot,vSeed;
      void main(){vec3 c=texture2D(map,(vAt+mix(vec2(.012,.02),vec2(.988,.98),vUv))/vec2(8.,6.)).rgb;
      float wave=.5+.5*sin(vZ*.22+time*.7);float light=(.62+.38*wave+.25*fract(vSeed*7.))*dim;
      c*=mix(light,1.15,vHot);c*=exp(-max(0.,vFar-4.)*.045);
      float glow=smoothstep(26.,0.,vZ-end);c=mix(c,vec3(.955,.96,.965),glow*glow*.9);
      gl_FragColor=vec4(c,1.);}`,
  }), count);
  const o = new THREE.Object3D(), rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0, last = -1; i < count; i++) {
    const a = i / PER_RING * Math.PI * 2, r = RADIUS + (i % 2 ? .12 : 0) + rnd(i) * .1, z = 3 - i / PER_RING * STEP;
    o.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
    o.up.set(0, 0, 1); o.lookAt(0, 0, z + 2.4); // чуть развёрнуты навстречу падающему
    o.rotateZ((rnd(i + 9) - .5) * .16);
    o.scale.setScalar(2.95 + rnd(i + 3) * .5);
    o.updateMatrix(); wall.setMatrixAt(i, o.matrix);
    let c = Math.floor(rnd(i + 31) * 48);
    if (WELL[c] === WELL[last]) c = (c + 7) % 48;
    cell[i] = last = c; seed[i] = rnd(i + 77);
  }
  geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 1));
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1));
  geo.setAttribute('hot', hot);
  wall.frustumCulled = false;
  scene.add(wall);

  const light = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;void main(){float d=length(u)*2.;gl_FragColor=vec4(.955,.96,.965,smoothstep(1.,.25,d));}',
  }));
  light.scale.setScalar(26);
  scene.add(light);

  let screens = [], aspect = 1, endZ = 0;
  const shots = new Map();
  const texture = href => {
    const id = href.split('/').at(-2);
    if (!shots.has(id)) shots.set(id, Object.assign(loader.load(`assets/shots/${id}.webp`), { anisotropy: 8 }));
    return shots.get(id);
  };
  onRole = () => {
    screens.forEach(s => { scene.remove(s); s.geometry.dispose(); s.material.dispose(); });
    screens = stops.map((stop, i) => {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 5.3 / 1.6), new THREE.MeshBasicMaterial({ map: texture(stop.href), transparent: true, side: THREE.DoubleSide }));
      s.userData = { stop, z: FIRST - i * GAP };
      s.renderOrder = 2 + stops.length - i;
      scene.add(s);
      return s;
    });
    endZ = FIRST - (stops.length - 1) * GAP - 21;
    uniforms.end.value = light.position.z = endZ;
    layout();
  };
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    const seen = 2 * VIEW * Math.tan(THREE.MathUtils.degToRad(31)) * aspect, wide = aspect > 1.05;
    screens.forEach(s => {
      const k = wide ? Math.min(1, seen * .61 / 5.3) : seen * .92 / 5.3;
      s.scale.setScalar(k);
      s.position.set(wide ? seen / 2 - 5.3 * k / 2 - seen * .04 : 0, wide ? 0 : .55, s.userData.z);
    });
  }

  /* Прокрутка: 0 наверху, 1…n напротив экранов, n+1 в свете */
  const at = i => i < 1 ? 2 : i > stops.length ? endZ + 2 : screens[i - 1].userData.z + VIEW;
  let goal = 0, now = 0, speed = 0, shown = -1, raf = 0, before = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false }, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const read = () => { const r = track.getBoundingClientRect(); goal = calm ? 0 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * (stops.length + 1); };

  function caption() {
    const i = Math.round(now), on = i >= 1 && i <= stops.length && Math.abs(now - i) < .17 ? i : 0;
    if (on === shown) return;
    shown = on;
    cap.classList.toggle('on', on > 0);
    if (!on) return;
    const { title, text, href } = stops[on - 1];
    cap.querySelector('b').textContent = title;
    cap.querySelector('span').textContent = text;
    cap.querySelector('a').href = href;
  }
  let hover = null, hotId = -1;
  function pick() {
    ndc.set(pointer.x, -pointer.y);
    ray.setFromCamera(ndc, camera);
    const hit = pointer.inside ? ray.intersectObjects([...screens.filter(s => s.material.opacity > .5), wall])[0] : null;
    const id = hit?.object === wall && hit.distance < 26 ? hit.instanceId : -1;
    hover = hit ? hit.object === wall ? id < 0 ? null : work[WELL[cell[id]]] : hit.object.userData.stop : null;
    hotId = id;
    canvas.style.cursor = hover ? 'pointer' : '';
    $('tip').textContent = hover?.title ?? '';
    $('tip').classList.toggle('on', !!hover && !shown);
  }
  function frame(t) {
    const dt = Math.min(.05, (t - before) / 1000 || .016), was = now;
    before = t;
    now += (goal - now) * (1 - Math.exp(-dt * 5.5));
    if (Math.abs(goal - now) < .0004) now = goal;
    speed += ((now - was) / dt - speed) * .12;
    const i = Math.min(stops.length, Math.floor(now)), f = now - i, k = ease(0, 1, f), bump = ease(.14, .5, f) * (1 - ease(.6, .95, f)), s = screens[i - 1];
    pointer.sx += (pointer.x - pointer.sx) * .06; pointer.sy += (pointer.y - pointer.sy) * .06;
    camera.position.set((s?.position.x ?? 0) * bump + pointer.sx * .55, (s?.position.y ?? 0) * bump - pointer.sy * .4, at(i) + (at(i + 1) - at(i)) * k);
    if (!i && !calm) camera.position.z -= Math.sin(t / 4200) * .25;
    camera.rotation.set(-pointer.sy * .05, -pointer.sx * .07, 0);
    camera.fov = 62 + Math.min(26, Math.abs(speed) * 17);
    camera.updateProjectionMatrix();
    wall.rotation.z = now * .85 + (calm ? 0 : t / 26000);
    const near = Math.abs(now - Math.round(now)) < .5 && Math.round(now) >= 1 && Math.round(now) <= stops.length ? 1 - ease(.12, .5, Math.abs(now - Math.round(now))) : 0;
    uniforms.dim.value = 1 - near * .78;
    uniforms.time.value = calm ? 0 : t / 1000;
    screens.forEach(m => { const d = camera.position.z - m.position.z; m.material.opacity = ease(.25, 1.5, d) * (1 - ease(20, 34, d)); m.visible = m.material.opacity > .01; });
    $('light').style.opacity = ease(stops.length + .45, stops.length + .74, now);
    $('intro').style.cssText = `opacity:${1 - ease(.04, .22, now)};visibility:${now > .22 ? 'hidden' : ''};transform:scale(${1 + now * 1.6})`;
    caption();
    pick();
    for (let n = 0; n < count; n++) { const to = n === hotId ? 1 : 0, v = hot.array[n]; if (v !== to) hot.array[n] = Math.abs(to - v) < .01 ? to : v + (to - v) * .16; }
    hot.needsUpdate = true;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  const stage = $('stage');
  stage.addEventListener('pointermove', e => {
    pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1;
    pointer.inside = e.target === canvas && e.pointerType !== 'touch';
    $('tip').style.translate = `${e.clientX}px ${e.clientY}px`;
  });
  stage.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('click', e => {
    pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1;
    pointer.inside = true; pick();
    if (e.pointerType === 'touch') pointer.inside = false;
    if (hover) location.href = hover.href;
  });
  addEventListener('scroll', read, { passive: true });
  new ResizeObserver(() => { layout(); read(); }).observe(canvas);
  onRole(); read(); now = goal;
  loader.load('assets/well.webp', map => {
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    uniforms.map.value = map;
    // Рисуем, только пока колодец на экране
    new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); before = 0; if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe(stage);
    document.documentElement.classList.add('ready');
  });
}
try { dive(); } catch (error) {
  console.warn(error);
  document.documentElement.classList.add('flat'); // без WebGL остаётся обложка и список
}

/* Кнопки контактов наклоняются за курсором, по ним скользит блик */
if (!calm) document.querySelectorAll('.ways a').forEach(a => {
  const set = (x, y) => { a.style.setProperty('--mx', x); a.style.setProperty('--my', y); };
  a.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = a.parentElement.getBoundingClientRect(); set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
  a.addEventListener('pointerleave', () => set(.5, .5));
});
