import test from 'node:test';
import assert from 'node:assert/strict';
import { quote } from './stay.js';

test('будни по обычной цене, пятница и суббота дороже', () => {
  assert.equal(quote(1000, '2027-01-04', '2027-01-06').total, 2000); // пн, вт
  assert.equal(quote(1000, '2027-01-07', '2027-01-10').total, 3500); // чт, пт, сб
});
test('скидка начинается с пятой ночи и не касается бани', () => {
  assert.equal(quote(1000, '2027-01-03', '2027-01-07').off, 0);
  const five = quote(1000, '2027-01-03', '2027-01-08', true);
  assert.deepEqual(five, { nights: 5, off: 500, total: 4500 + 75000 });
});
test('неверные даты дают понятную ошибку', () => {
  for (const [a, b] of [['2027-01-05', '2027-01-05'], ['2027-01-06', '2027-01-05'], ['', '2027-01-05'], ['2027-01-01', '2027-03-01']])
    assert.ok(quote(1000, a, b).error);
});
