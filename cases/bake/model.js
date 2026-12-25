export const PRICE = 1100, COST = 380, MAX = 80;
export const WEEK = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const USUAL = [26, 28, 31, 33, 44, 61, 52];

/** Вымышленная история: сколько круассанов спросили за двенадцать последних недель. */
export const HISTORY = USUAL.map((base, d) => Array.from({ length: 12 }, (_, w) => base + Math.round(Math.sin((w + 1) * (d + 3) * 1.7) * base * .28)));

/** Прибыль дня: продаём не больше спроса, непроданное списываем. */
export const profit = (baked, asked) => Math.min(baked, asked) * PRICE - baked * COST;
const mean = list => list.reduce((s, v) => s + v, 0) / list.length;

export function outlook(baked, history) {
  return {
    profit: mean(history.map(asked => profit(baked, asked))),
    sold: mean(history.map(asked => Math.min(baked, asked))),
    short: history.filter(asked => asked > baked).length,
  };
}
/** Сколько печь, чтобы в среднем заработать больше всего. При равенстве меньше списаний. */
export function best(history) {
  let top = 0;
  for (let n = 1; n <= MAX; n++) if (outlook(n, history).profit > outlook(top, history).profit + 1e-9) top = n;
  return top;
}
