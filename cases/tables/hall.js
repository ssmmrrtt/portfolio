export const DURATION = 120, OPEN = 720, LAST = 1260; // минуты от полуночи
export const TABLES = [
  { id: 1, seats: 2, x: 130, y: 130, place: 'у окна' }, { id: 2, seats: 2, x: 330, y: 130, place: 'у окна' },
  { id: 3, seats: 2, x: 530, y: 130, place: 'у окна' }, { id: 4, seats: 4, x: 780, y: 160, place: 'в углу' },
  { id: 5, seats: 4, x: 170, y: 350, place: 'в центре' }, { id: 6, seats: 4, x: 410, y: 350, place: 'в центре' },
  { id: 7, seats: 6, x: 720, y: 390, place: 'в центре' }, { id: 8, seats: 2, x: 130, y: 580, place: 'у стены' },
  { id: 9, seats: 8, x: 460, y: 580, place: 'у камина' },
];

const overlaps = (a, b) => a < b + DURATION && b < a + DURATION;
export const isFree = (bookings, table, day, time) =>
  !bookings.some(b => b.table === table && b.day === day && overlaps(b.time, time));

/** Самый маленький свободный стол, куда поместится компания. */
export const suggest = (bookings, day, time, guests) =>
  TABLES.filter(t => t.seats >= guests && isFree(bookings, t.id, day, time)).sort((a, b) => a.seats - b.seats)[0] ?? null;

/** Проверяет и добавляет бронь. Возвращает новый список или текст ошибки. */
export function book(bookings, { table, day, time, guests }) {
  const t = TABLES.find(x => x.id === table);
  if (!t) return { error: 'Такого стола нет' };
  if (!(time >= OPEN && time <= LAST)) return { error: 'В это время зал закрыт' };
  if (!(guests >= 1 && guests <= t.seats)) return { error: `За этим столом мест: ${t.seats}` };
  if (!isFree(bookings, table, day, time)) return { error: 'Этот стол уже заняли' };
  return { bookings: [...bookings, { table, day, time, guests }] };
}
