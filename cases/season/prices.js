// Цены вымышлены, тенге за килограмм с января по декабрь
export const FRUITS = [
  { id: 'strawberry', name: 'Клубника', tone: '#FFD6D3', prices: [4900, 4700, 4200, 3300, 1900, 1100, 1400, 2300, 3200, 3900, 4400, 4800] },
  { id: 'apple', name: 'Яблоки', tone: '#F9D3CB', prices: [720, 760, 820, 880, 940, 960, 820, 560, 420, 400, 520, 640] },
  { id: 'watermelon', name: 'Арбуз', tone: '#D8F0DC', prices: [1500, 1550, 1450, 1200, 780, 420, 240, 150, 210, 620, 1100, 1400] },
  { id: 'peach', name: 'Персики', tone: '#FFDFC2', prices: [3600, 3700, 3500, 3000, 2200, 1300, 850, 760, 1100, 2100, 2900, 3400] },
  { id: 'pomegranate', name: 'Гранат', tone: '#F7CFD6', prices: [1600, 1750, 1900, 2150, 2400, 2500, 2450, 2200, 1500, 980, 1050, 1300] },
];
export const cheapest = prices => prices.indexOf(Math.min(...prices));
/** Во сколько раз самый дорогой месяц дороже самого дешёвого. */
export const swing = prices => Math.max(...prices) / Math.min(...prices);

/** Плавная линия через двенадцать точек: доля высоты в каждой из steps точек оси. Между месяцами цена не выходит за соседние значения. */
export function curve(prices, steps = 96) {
  const max = Math.max(...prices) / .8, slopes = prices.slice(1).map((p, i) => p - prices[i]);
  // наклон в точке: гармоническое среднее соседних отрезков, на пиках и впадинах ноль
  const lean = prices.map((_, i) => { const a = slopes[i - 1], b = slopes[i]; return a * b > 0 ? 2 * a * b / (a + b) : 0; });
  return Array.from({ length: steps + 1 }, (_, i) => {
    const at = Math.min(11, Math.max(0, i / steps * 12 - .5)), a = Math.min(10, Math.floor(at)), t = at - a, u = 1 - t;
    return (u * u * (1 + 2 * t) * prices[a] + t * u * u * lean[a] + t * t * (3 - 2 * t) * prices[a + 1] - t * t * u * lean[a + 1]) / max;
  });
}
