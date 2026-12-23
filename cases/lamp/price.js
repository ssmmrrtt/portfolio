export const SHAPES = { dome: ['Купол', 18000], cone: ['Конус', 15000], globe: ['Шар', 22000] };
export const COLORS = { clay: ['Глина', '#C47C62'], sand: ['Песок', '#E3D3BE'], graphite: ['Графит', '#4B4542'], moss: ['Мох', '#6F7A55'], sky: ['Лёд', '#9DB4BE'] };
export const LIMITS = { size: [25, 60, 5], cord: [50, 200, 10], count: [1, 6, 1] };
export const DEFAULT = { shape: 'dome', color: 'clay', size: 40, cord: 100, count: 1 };

/** Цена в тенге: форма, надбавка за размер и длинный шнур, скидка 10% от трёх штук. */
export function price({ shape, size, cord, count }) {
  const one = SHAPES[shape][1] + (size - 25) * 400 + Math.max(0, cord - 100) * 40;
  const full = one * count, discount = count >= 3 ? full / 10 : 0;
  return { one, full, discount, total: full - discount };
}

export const serialize = c => new URLSearchParams(c).toString();

/** Ссылку мог изменить кто угодно: неизвестные и лишние значения заменяются обычными. */
export function parse(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, '')), c = { ...DEFAULT };
  if (Object.hasOwn(SHAPES, p.get('shape') ?? '')) c.shape = p.get('shape');
  if (Object.hasOwn(COLORS, p.get('color') ?? '')) c.color = p.get('color');
  for (const [key, [min, max, step]] of Object.entries(LIMITS)) {
    const v = Number(p.get(key) || NaN);
    if (v >= min && v <= max && (v - min) % step === 0) c[key] = v;
  }
  return c;
}
