import assert from 'node:assert/strict';
import test from 'node:test';
import { CARS, TIMES, plate, total } from './rent.js';

test('цена зависит от времени, свой номер добавляет 5 000', () => {
  assert.equal(total(CARS[0], TIMES[0], ''), 90000);
  assert.equal(total(CARS[1], TIMES[1], ''), 135000);
  assert.equal(total(CARS[2], TIMES[2], 'KZ'), 335000);
});
test('номер очищается и делится на группы', () => {
  assert.equal(plate('707abt02'), '707 ABT 02');
  assert.equal(plate('my car!'), 'MYC AR');
  assert.equal(plate('ab'), 'AB');
  assert.equal(plate('<b>привет'), 'B');
  assert.equal(plate('123456789000'), '123 456 78');
});
