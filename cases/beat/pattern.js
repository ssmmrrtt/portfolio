export const TRACKS = ['Бочка', 'Малый', 'Хлопок', 'Тарелка', 'Бас'], STEPS = 16;
export const PRESETS = {
  Хаус: '8888.0808.0000.2222.2a2a.124', 'Хип-хоп': '8129.0808.0008.aaaa.8120.90', Брейк: 'a0a4.0849.0000.aaab.a0a0.165',
};

/** Дорожка это 16 бит, левый шаг старший. Пример адреса: 8888.0808.0000.2222.2a2a.124 */
export const encode = ({ grid, bpm }) =>
  [...grid.map(row => row.reduce((n, on) => n * 2 + on, 0).toString(16).padStart(4, '0')), bpm].join('.');

/** Возвращает null, если адрес испорчен. */
export function decode(text) {
  const m = /^((?:[0-9a-f]{4}\.){5})(\d{2,3})$/.exec(text);
  if (!m || +m[2] < 70 || +m[2] > 170) return null;
  return { bpm: +m[2], grid: m[1].split('.').slice(0, 5).map(h => [...parseInt(h, 16).toString(2).padStart(STEPS, '0')].map(Number)) };
}
