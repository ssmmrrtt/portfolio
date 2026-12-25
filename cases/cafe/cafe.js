import { $, calm, money } from '../site.js';

// tone: цвет края фотографии, им красится весь экран
const MENU = [
  { id: 'cappuccino', name: 'Капучино', note: 'Двойной эспрессо и плотная молочная пена.', price: 1400, tone: '#D1B25B', at: '50% 40%' },
  { id: 'cortado', name: 'Кортадо', note: 'Маленький и крепкий: кофе и молоко поровну.', price: 1300, tone: '#CFDCD6', at: '45% 55%' },
  { id: 'iced', name: 'Айс-латте', note: 'Холодное молоко, лёд и свежий эспрессо сверху.', price: 1700, tone: '#DFE3E0', at: '50% 62%' },
  { id: 'matcha', name: 'Матча', note: 'Взбиваем бамбуковым венчиком, сахар не кладём.', price: 1900, tone: '#E3E7EE', at: '50% 72%' },
  { id: 'croissant', name: 'Круассан', note: 'Печём в семь утра и ещё раз в полдень.', price: 1100, tone: '#EBCFB0', at: '50% 50%' },
  { id: 'cheesecake', name: 'Чизкейк', note: 'Сливочный, с горстью черники.', price: 2200, tone: '#DDE6E8', at: '45% 100%' },
];
const KEY = 'portfolio-cafe', MAX = 20;
let now, cart = {};
try {
  const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
  for (const { id } of MENU) if (Number.isInteger(saved[id]) && saved[id] > 0) cart[id] = Math.min(MAX, saved[id]);
} catch { /* испорченная запись: начинаем с пустого заказа */ }

/* Карусель: напитки стоят на большом колесе, выбранный наверху */
const cards = MENU.map((item, i) => {
  const b = document.createElement('button'), img = new Image();
  b.type = 'button'; b.ariaLabel = item.name;
  img.src = item.id + '.webp'; img.alt = ''; img.draggable = false;
  img.style.objectPosition = item.at;
  b.append(img);
  b.onclick = () => { if (Math.abs(pull) < .05) turn(i); };
  return b;
});
$('wheel').append(...cards);
let index = 0, pull = 0, grab = null;
// Кратчайший путь по кругу, чтобы после последнего шёл первый
const gap = i => { const n = MENU.length; return ((i - index + pull + n * 1.5) % n + n) % n - n / 2; };
function place() {
  cards.forEach((b, i) => { const d = gap(i); b.style.setProperty('--d', d); b.style.opacity = Math.abs(d) > 2.4 ? 0 : 1; b.style.zIndex = 9 - Math.round(Math.abs(d)); b.tabIndex = Math.abs(d) < 1.5 ? 0 : -1; });
}
function turn(i) {
  index = (i + MENU.length) % MENU.length;
  pull = 0;
  now = MENU[index];
  place();
  $('menu').style.setProperty('--tone', now.tone);
  $('note').textContent = now.note;
  $('add').textContent = `В заказ, ${money(now.price)}`;
  $('title').textContent = now.name;
  if (!calm) $('title').animate({ clipPath: ['inset(0 0 100% 0)', 'inset(-10% 0 -20% 0)'], transform: ['translateY(30%)', 'none'] }, { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
}
$('prev').onclick = () => turn(index - 1);
$('next').onclick = () => turn(index + 1);
$('wheel').addEventListener('pointerdown', e => { grab = e.clientX; pull = 0; });
addEventListener('pointermove', e => {
  if (grab === null) return;
  pull = (e.clientX - grab) / 320;
  $('wheel').classList.add('drag');
  place();
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => {
  if (grab === null) return;
  grab = null;
  $('wheel').classList.remove('drag');
  if (Math.abs(pull) < .05) return;
  const step = Math.round(pull) || (Math.abs(pull) > .18 ? Math.sign(pull) : 0), moved = pull;
  turn(index - step);
  pull = moved; setTimeout(() => { pull = 0; }); // чтобы отпускание не считалось нажатием на карточку
});

/* Чашка: приближение, закрутка и круг, за которым открывается меню */
const SAY = ['Два глотка эспрессо', 'Молоко тоньше шёлка', 'Спираль до самого края'];
function swirl() {
  const canvas = $('cup'), gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error('Нет WebGL');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, `precision highp float;
    uniform sampler2D map;uniform vec2 size;uniform float zoom,twist,dark,hole,time,draw,shift;
    void main(){
      vec2 q=(gl_FragCoord.xy-size*.5)/min(size.x,size.y);float r=length(q),a=atan(q.y,q.x);
      float edge=hole*(1.+.035*sin(a*5.+time*1.4)+.025*sin(a*9.-time*1.9));
      if(r<edge-.004){gl_FragColor=vec4(0.);return;}
      vec2 u=q/zoom;float d=length(u),turn=twist*exp(-d*7.);
      float c=cos(turn),s=sin(turn);u=mat2(c,-s,s,c)*u;
      u+=.004*twist*vec2(sin(u.y*40.+time),cos(u.x*36.+time*.8))*smoothstep(.3,.0,d);
      vec2 t=vec2(.505,.497)+vec2(u.x,u.y)*vec2(.98,.98);
      vec3 k=texture2D(map,clamp(t,.002,.998)).rgb;
      vec2 o=abs(t-.5)*2.;k=mix(k,vec3(.035,.02,.014),smoothstep(.82,1.,max(o.x,o.y)));
      k*=dark;
      // карамельная линия рисует спираль, пока чашка появляется
      float arm=r-(mod(a+6.2832,6.2832)/6.2832*.09),ring=abs(fract(arm/.09)-.5)*.09,path=floor(arm/.09)+mod(a+6.2832,6.2832)/6.2832;
      float line=smoothstep(.0085,.0055,ring)*step(path,draw*12.)*smoothstep(.0,.03,r)*(1.-smoothstep(.62,1.,draw));
      k=mix(k*smoothstep(.45,1.,draw),vec3(.85,.56,.24),line);
      k=mix(vec3(.85,.56,.24),k,smoothstep(edge,edge+.018,r+step(hole,.001)));
      gl_FragColor=vec4(k,1.);
    }`]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const set = (name, ...v) => gl[`uniform${v.length}f`](gl.getUniformLocation(program, name), ...v);
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const [first, last] = $('hero').children;
  let p = 0, start = 0, raf = 0;
  const goal = () => { const r = $('pour').getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
  function frame(t) {
    start ||= t;
    p += (goal() - p) * .13;
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 1.5), tall = h > w;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); }
    const hole = step(.62, .8, p) * (Math.hypot(w, h) / Math.min(w, h) * .56);
    set('size', canvas.width, canvas.height);
    set('zoom', (tall ? 1.15 : 1.02) + step(0, .4, p) * 3.6 + p * .6);
    set('twist', step(.06, .7, p) * 11 + .12 * Math.sin(t / 2600));
    set('dark', 1 - step(.18, .32, p) * .52);
    set('hole', hole); set('time', t / 1000);
    set('draw', p > .02 ? 1 : Math.min(1, (t - start) / 2100));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const away = step(.02, .2, p), open = step(.55, 1, (t - start) / 2100);
    first.style.cssText = `transform:translate(${-away * 60}vw,0) rotate(${-away * 14}deg);opacity:${open * (1 - away)}`;
    last.style.cssText = `transform:translate(${away * 60}vw,0) rotate(${-away * 14}deg);opacity:${open * (1 - away)}`;
    const k = (p - .26) / .12, i = Math.floor(k), f = k - i, on = i >= 0 && i < SAY.length;
    if (on && $('say').textContent !== SAY[i]) $('say').textContent = SAY[i];
    $('say').style.cssText = `opacity:${on ? step(0, .25, f) * (1 - step(.75, 1, f)) : 0};transform:scale(${.86 + f * .28}) rotate(${(f - .5) * -7}deg)`;
    $('menu').classList.toggle('on', p > .6);
    raf = requestAnimationFrame(frame);
  }
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame); }).observe($('room'));
  };
  img.onerror = flat;
  img.src = 'crema.webp';
}
const flat = () => document.documentElement.classList.add('flat');
try { if (calm) flat(); else swirl(); } catch (error) { console.warn(error); flat(); }

function render() {
  const lines = MENU.filter(m => cart[m.id]);
  $('lines').replaceChildren(...lines.length ? lines.map(m => {
    const li = document.createElement('li'), name = document.createElement('span'), count = document.createElement('output');
    name.textContent = m.name; count.textContent = cart[m.id];
    const step = (sign, d, label) => Object.assign(document.createElement('button'), {
      type: 'button', textContent: sign, ariaLabel: `${label}: ${m.name}`, onclick: () => change(m.id, d),
    });
    li.append(name, step('−', -1, 'Убрать'), count, step('+', 1, 'Добавить'), money(m.price * cart[m.id]));
    return li;
  }) : [Object.assign(document.createElement('li'), { textContent: 'Заказ пуст. Выберите что-нибудь в меню выше.' })]);
  $('badge').textContent = lines.reduce((n, m) => n + cart[m.id], 0);
  $('total').textContent = money(lines.reduce((n, m) => n + m.price * cart[m.id], 0));
  $('send').disabled = !lines.length;
}
function change(id, d) {
  cart[id] = Math.min(MAX, (cart[id] ?? 0) + d);
  if (cart[id] < 1) delete cart[id];
  try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* в приватном режиме заказ живёт до закрытия вкладки */ }
  $('done').textContent = '';
  render();
}
$('add').onclick = () => {
  change(now.id, 1);
  if (!calm) $('badge').animate({ transform: ['scale(1)', 'scale(1.5)', 'scale(1)'] }, 350);
};
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const text = `${$('name').value.trim() || 'Гость'}, заказ собран: ${$('when').value.toLowerCase()} всё будет готово. Это демо, в кофейню ничего не ушло.`;
  for (const id of Object.keys(cart)) change(id, -MAX);
  $('done').textContent = text;
});
turn(0);
render();
