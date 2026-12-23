// node --test cases/tables/hall.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAST, TABLES, book, isFree, suggest } from './hall.js';

const day = '2026-12-24', one = [{ table: 1, day, time: 1140, guests: 2 }];
test('бронь держит стол два часа, встык можно', () => {
  assert.deepEqual([1020, 1050, 1140, 1230, 1260].map(t => isFree(one, 1, day, t)), [true, false, false, false, true]);
  assert.ok(isFree(one, 2, day, 1140) && isFree(one, 1, '2026-12-25', 1140));
});
test('подбирается самый маленький подходящий стол', () => {
  assert.equal(suggest(one, day, 1140, 2).id, 2);
  assert.equal(suggest([], day, 1140, 5).seats, 6);
  const full = TABLES.map(t => ({ table: t.id, day, time: 1140, guests: 1 }));
  assert.equal(suggest(full, day, 1200, 1), null);
});
test('неверная бронь отклоняется с причиной', () => {
  assert.match(book(one, { table: 1, day, time: 1200, guests: 2 }).error, /заняли/);
  assert.match(book([], { table: 1, day, time: 1140, guests: 3 }).error, /мест: 2/);
  assert.match(book([], { table: 1, day, time: LAST + 30, guests: 1 }).error, /закрыт/);
  assert.match(book([], { table: 99, day, time: 1140, guests: 1 }).error, /нет/);
  assert.equal(book(one, { table: 1, day, time: LAST, guests: 2 }).bookings.length, 2);
});
