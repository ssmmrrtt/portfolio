export const LEVELS = [[80, .842], [90, 1.282], [95, 1.645], [99, 2.326]]; // вероятность не остаться без товара, %, и её z
export const HORIZON = 60;

export const GOODS = { coffee: ['Кофе в зёрнах', 14, 6], cups: ['Стаканы', 22, 4], syrup: ['Сиропы', 6, 4] };
/** Продажи за 90 дней: выходные выше, шум с постоянным зерном. */
export function history(key) {
  const [, mean, spread] = GOODS[key];
  let seed = 1000 + mean * 77 + spread;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  return Array.from({ length: 90 }, (_, d) =>
    Math.max(0, Math.round(mean * (d % 7 > 4 ? 1.4 : .84) + (random() + random() + random() - 1.5) * spread * 1.6)));
}

export function plan(sales, { lead, cycle, z }) {
  const mean = sales.reduce((s, v) => s + v, 0) / sales.length;
  const sd = Math.sqrt(sales.reduce((s, v) => s + (v - mean) ** 2, 0) / (sales.length - 1));
  const safety = Math.ceil(z * sd * Math.sqrt(lead)); // разброс растёт как корень из срока
  return { mean, sd, safety, point: Math.ceil(mean * lead) + safety, size: Math.ceil(mean * cycle) };
}

/** Проигрывает дни вперёд: утром приход, днём продажи, вечером решение о заказе. */
export function simulate(demand, have, { point, size, lead }, ordering = true) {
  let stock = have;
  const days = [], orders = [], coming = [];
  demand.forEach((want, day) => {
    while (coming[0]?.day === day) stock += coming.shift().size;
    const sold = Math.min(stock, want);
    stock -= sold;
    days.push({ stock, lost: want - sold });
    const position = stock + coming.reduce((s, o) => s + o.size, 0);
    if (ordering && position <= point) {
      const amount = size + point - position; // добираем до точки заказа и берём партию
      coming.push({ day: day + lead, size: amount });
      orders.push({ day, size: amount });
    }
  });
  return { days, orders, empty: days.findIndex(d => d.lost > 0) };
}
