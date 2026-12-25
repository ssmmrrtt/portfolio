import * as THREE from 'three';

/* Домик на скале. build(canvas) возвращает функцию: доля стройки 0…1 -> цвет неба и вечер ли */
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

function cliff() {
  const geo = new THREE.IcosahedronGeometry(1, 24), pos = geo.attributes.position, colors = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const wave = (x, y, z) => Math.sin(x * 2.1 + z * 1.3) * .5 + Math.sin(y * 3.7 + x * 2.9) * .28 + Math.sin(z * 5.3 - y * 4.1 + x) * .2 + Math.sin(x * 11 + y * 9 + z * 13) * .07;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = wave(v.x * 2, v.y * 2, v.z * 2), r = 1 + n * .17;
    let x = v.x * 7.4 * r, y = v.y * 9 * r - 5.2, z = v.z * 5.6 * r;
    x += Math.sin(y * 1.1) * .5; // уступы
    if (y > -.2) y = -.2 + (y + .2) * .06 + n * .05; // ровная площадка под дом
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const up = b.clone().sub(a).cross(c.clone().sub(a)).normalize().y, k = .34 + rnd(i) * .1, snow = up > .5;
    for (let j = 0; j < 3; j++) colors.push(...(snow ? [.93, .94, .97] : [k * 1.08, k * .98, k * .9]));
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}

export function build(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 120);
  scene.add(cliff());

  const sun = new THREE.DirectionalLight('#fff1dc', 3.4), sky = new THREE.HemisphereLight('#fdf4e6', '#9b8a78', 1.7);
  sun.position.set(9, 13, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, far: 40 });
  scene.add(sun, sky);

  /* Детали: [форма, цвет, место, поворот, откуда прилетает] в порядке стройки */
  const pine = '#b98552', dark = '#3b2b23', roof = '#7b3325', stone = '#8d857c', steel = '#2b2d30';
  const parts = [], house = new THREE.Group(), warm = [];
  scene.add(house);
  house.rotation.y = -.42;
  const add = (geo, color, at, turn = [0, 0, 0], from = [0, 7, 0], { glass, ...extra } = {}) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: .85, transparent: true, ...extra }), mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !glass; mesh.receiveShadow = true;
    const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: '#6d5a4a', transparent: true }));
    mesh.rotation.set(...turn); line.rotation.set(...turn); line.position.set(...at);
    house.add(mesh, line);
    parts.push({ mesh, line, at: new THREE.Vector3(...at), from: new THREE.Vector3(...from), tilt: (rnd(parts.length) - .5) * .9, turn });
    return mesh;
  };
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const L = 5.4, half = 2.3, H = 4.3, slope = Math.atan2(half, H), side = Math.hypot(half, H); // дом вдоль z, щипец смотрит на зрителя
  for (const x of [-1.9, 0, 1.9]) for (const z of [-2, 0, 2, 3.7]) add(new THREE.CylinderGeometry(.16, .2, .8, 8), stone, [x, -.02, z], [0, 0, 0], [0, -4, 0]);
  add(box(5.2, .16, L + 2.6), dark, [0, .42, .9]);
  for (let i = 0; i < 11; i++) add(box(5.2, .06, .62), pine, [0, .53, -1.95 + i * .7 - .15], [0, 0, 0], [i % 2 ? 8 : -8, 1.5, 0]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) add(box(.17, side + .1, .17), dark, [s * half / 2, .55 + H / 2, -L / 2 + i * L / 4], [0, 0, s * slope], [s * 5, 6, 0]);
  add(box(.2, .2, L + .5), dark, [0, .55 + H, 0], [0, 0, 0], [0, 8, 0]);
  add(new THREE.ExtrudeGeometry(new THREE.Shape([[-half + .12, 0], [half - .12, 0], [0, H - .22]].map(p => new THREE.Vector2(...p))), { depth: .1, bevelEnabled: false }), pine, [0, .56, -L / 2 + .1], [0, 0, 0], [0, 0, -9]);
  // комната: печь, труба, кровать под крышей
  add(new THREE.CylinderGeometry(.3, .34, .9, 16), steel, [-.55, 1.02, -.9]);
  add(new THREE.CylinderGeometry(.09, .09, 4.6, 12), steel, [-.55, 3.7, -.9], [0, 0, 0], [0, 9, 0]);
  add(box(1.5, .3, 1.7), '#d9cdbd', [.75, .74, -1.4]);
  add(box(1.2, .12, .7), pine, [.7, 1.05, .8]);
  const pane = { glass: true, opacity: .4, roughness: .05, metalness: .3, emissive: new THREE.Color('#ff9a3d'), emissiveIntensity: 0 };
  const tri = (a, b, c, d) => new THREE.ExtrudeGeometry(new THREE.Shape([a, b, c, d].filter(Boolean).map(p => new THREE.Vector2(...p))), { depth: .04, bevelEnabled: false });
  const top = x => (H - .2) * (1 - Math.abs(x) / (half - .1));
  for (const [x0, x1] of [[-2.1, -1.05], [-1.05, 0], [0, 1.05], [1.05, 2.1]]) warm.push(add(tri([x0, 0], [x1, 0], top(x1) > .2 ? [x1, top(x1)] : null, top(x0) > .2 ? [x0, top(x0)] : null), '#cfe0e6', [0, .57, L / 2 - .12], [0, 0, 0], [0, 0, 9], pane));
  for (const x of [-1.05, 0, 1.05]) add(box(.09, top(x), .12), dark, [x, .57 + top(x) / 2, L / 2 - .08], [0, 0, 0], [0, 5, 4]);
  add(box(2 * half * (1 - 1.9 / H), .1, .12), dark, [0, 2.45, L / 2 - .08], [0, 0, 0], [7, 0, 3]);
  // крыша досками от карниза к коньку
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const k = (i + .5) / 9;
    add(box(.1, side / 9 + .05, L + .7), i % 2 ? roof : '#873b2b', [s * (half * (1 - k) + .13), .5 + H * k + .03, .05], [0, 0, s * slope], [s * 7, 5, 0]);
  }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) add(box(.08, .85, .08), dark, [s * 2.5, .98, 2.85 + i * .62]); add(box(.08, .08, 1.5), dark, [s * 2.5, 1.42, 3.45]); }
  add(box(5.08, .08, .08), dark, [0, 1.42, 4.12]);
  for (let i = 0; i < 6; i++) add(box(.06, .85, .06), dark, [-2.1 + i * .84, .98, 4.12]);
  // снег на коньке и ели
  add(box(.62, .12, L + .72), '#f3f5fa', [0, .63 + H, .05], [0, 0, 0], [0, 5, 0]);
  const tree = (x, z, h) => { for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(h * .27 * (1 - i * .2), h * .42, 7), new THREE.MeshStandardMaterial({ color: ['#2d4238', '#35503f', '#3d5a47', '#dfe7ea'][i], flatShading: true, roughness: 1 })); t.position.set(x, -.1 + h * (.25 + i * .2), z); t.rotation.y = i + x; t.castShadow = true; scene.add(t); } };
  tree(-5, -1.4, 3.6); tree(-4.1, -3, 4.6); tree(5, -2.2, 4); tree(4, -3.6, 5); tree(5.7, -.4, 2.4);

  const fire = new THREE.PointLight('#ff9540', 0, 16, 1.6), porch = new THREE.PointLight('#ffb060', 0, 12, 1.8);
  fire.position.set(0, 1.9, .3); porch.position.set(0, 1.6, 4.4);
  house.add(fire, porch);
  const flakes = new Float32Array(900).map((_, i) => (rnd(i) - .5) * [26, 18, 22][i % 3]);
  const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(flakes, 3)), new THREE.PointsMaterial({ color: '#fff', size: .055, transparent: true, opacity: 0 }));
  scene.add(snow);

  const day = new THREE.Color('#efe6d8'), gold = new THREE.Color('#e3a87c'), night = new THREE.Color('#16202e'), now = new THREE.Color();
  let size = '';
  return (p, t, mx, my) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, wide = w > h * 1.05;
    if (size !== w + 'x' + h) { size = w + 'x' + h; renderer.setSize(w, h, false); camera.aspect = w / h; }
    const done = step(.68, .97, p), dusk = step(.66, .8, p);
    parts.forEach((part, i) => {
      const at = .05 + i / parts.length * .5, k = step(at, at + .1, p), far = 1 - k;
      part.mesh.position.copy(part.at).addScaledVector(part.from, far * far);
      part.mesh.rotation.set(part.turn[0] + part.tilt * far, part.turn[1], part.turn[2] + part.tilt * far);
      part.mesh.visible = k > 0;
      part.mesh.material.opacity = Math.min(1, k * 2.5) * (warm.includes(part.mesh) ? .4 + done * .35 : 1);
      part.line.material.opacity = .62 * (1 - k);
      part.line.visible = k < 1;
    });
    warm.forEach(m => { m.material.emissiveIntensity = done * 1.5; });
    fire.intensity = done * (90 + Math.sin(t * 7) * 5 + Math.sin(t * 13) * 4); porch.intensity = done * 26;
    now.copy(day).lerp(gold, dusk).lerp(night, step(.8, 1, p));
    sun.intensity = 3.4 - done * 3.05; sun.color.set('#fff1dc').lerp(gold, dusk).lerp(new THREE.Color('#8fb0e0'), step(.8, 1, p));
    sky.intensity = 1.7 - done * 1.15; sky.color.set('#fdf4e6').lerp(new THREE.Color('#5f7fb0'), done);
    snow.material.opacity = done * .85;
    snow.position.y = -(t * .35 % 3); snow.position.x = Math.sin(t * .2) * .6;
    const angle = .62 - p * 1.05 + mx * .1, dist = (wide ? 27 : 34) - step(.55, 1, p) * 5;
    camera.position.set(Math.sin(angle) * dist, 3.6 + (1 - p) * 4 - my * .8, Math.cos(angle) * dist);
    camera.lookAt(0, wide ? 0.4 : -.6, 0);
    // в широком окне дом стоит правее текста
    if (wide) camera.setViewOffset(w, h, -w * .17, 0, w, h); else camera.setViewOffset(w, h, 0, h * .1, w, h);
    renderer.render(scene, camera);
    return { sky: '#' + now.getHexString(), dusk: p > .8 };
  };
}
