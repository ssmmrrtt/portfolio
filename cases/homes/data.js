// Квартиры вымышлены. Поля: комнат, площадь, цена, этаж, район, что видно на фото
export const HOMES = [
  [1, 1, 41, 27.9, 7, 'Алмалинский', 'Рабочий стол у окна'], [2, 3, 118, 124, 14, 'Медеуский', 'Гостиная в пол этажа'],
  [3, 2, 64, 38.5, 3, 'Ауэзовский', 'Красные стулья в столовой'], [4, 3, 86, 47.9, 2, 'Ауэзовский', 'Пустая, со свежим ремонтом'],
  [5, 2, 72, 69.5, 9, 'Бостандыкский', 'Светлая, окна на две стороны'], [6, 1, 46, 39.9, 11, 'Бостандыкский', 'Солнце весь вечер'],
  [7, 2, 68, 52, 16, 'Алмалинский', 'Вид на город'], [8, 1, 38, 21.4, 5, 'Ауэзовский', 'Тихий двор'],
  [9, 2, 58, 44.5, 4, 'Алмалинский', 'Балкон за занавеской'], [10, 4, 142, 139, 2, 'Медеуский', 'Кухня и гостиная вместе'],
];
export const SCHEMA = 'create table homes (id integer primary key, rooms int, area real, price real, floor int, district text, note text)';
const ORDER = { price: 'price', metre: 'price / area', area: 'area desc' };

/** Запрос с параметрами. Сравниваем цену метра со средней по району до отбора, иначе фильтр исказит район. */
export function build({ max, rooms, district, sort }) {
  const where = ['price <= $max'], params = { $max: max };
  if (rooms) { where.push(rooms >= 3 ? 'rooms >= $rooms' : 'rooms = $rooms'); params.$rooms = rooms; }
  if (district) { where.push('district = $district'); params.$district = district; }
  return {
    params,
    sql: `with market as (
  select *, avg(price / area) over (partition by district) as usual
  from homes
)
select id, rooms, area, price, floor, district, note,
       round(100 * (price / area / usual - 1)) as diff
from market
where ${where.join('\n  and ')}
order by ${ORDER[sort] ?? ORDER.price}, id`,
  };
}
