export const CARS = [
  { id: 'camaro', name: 'Camaro', note: 'Низкий, злой и блестит, как крышка рояля', price: 90000 },
  { id: 'impala', name: 'Impala', note: 'Пять метров хрома и диван вместо сиденья', price: 75000 },
  { id: 'pagoda', name: 'Pagoda', note: 'Кабриолет для тех, кто никуда не спешит', price: 110000 },
];
// rate: во сколько раз дороже одного вечера
export const TIMES = [
  { id: 'evening', name: 'Вечер', note: '18:00–23:00', rate: 1 },
  { id: 'day', name: 'Сутки', note: 'Ключи утром, возврат утром', rate: 1.8 },
  { id: 'weekend', name: 'Выходные', note: 'С пятницы до воскресенья', rate: 3 },
];
export const PLATE = 5000, DEFAULT = '707 ABT 02';

/** Номер для таблички: только латиница и цифры, до восьми знаков, группами 3-3-2. */
export const plate = text => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8).replace(/^(.{3})(.{1,3})?(.{1,2})?$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
export const total = (car, time, number) => car.price * time.rate + (number ? PLATE : 0);
