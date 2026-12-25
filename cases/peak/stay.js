export const HOUSES = [
  { id: 'chalet', name: 'Шале', note: 'До 6 гостей, терраса и камин', price: 78000 },
  { id: 'forest', name: 'Шалаш', note: 'До 2 гостей, стеклянная стена в лес', price: 46000 },
  { id: 'hut', name: 'Красный дом', note: 'До 4 гостей, выше всех по склону', price: 59000 },
];
const WEEKEND = 1.25, LONG = 5, DISCOUNT = .1, SAUNA = 15000, DAY = 864e5;

/** Стоимость отдыха. Ночь с пятницы и с субботы дороже, от пяти ночей скидка на проживание. */
export function quote(price, from, to, sauna) {
  // UTC, чтобы перевод часов не съел ночь
  const start = Date.parse(from), nights = Math.round((Date.parse(to) - start) / DAY);
  if (!(nights >= 1)) return { error: 'Выезд должен быть позже заезда' };
  if (nights > 30) return { error: 'Бронируем не больше чем на 30 ночей' };
  let rooms = 0;
  for (let i = 0; i < nights; i++) rooms += price * ([5, 6].includes(new Date(start + i * DAY).getUTCDay()) ? WEEKEND : 1);
  const off = nights >= LONG ? Math.round(rooms * DISCOUNT) : 0;
  return { nights, off, total: rooms - off + (sauna ? SAUNA * nights : 0) };
}
