import test from 'node:test';
import assert from 'node:assert/strict';
import { FRUITS, cheapest, curve, swing } from './prices.js';

test('у каждого фрукта двенадцать цен', () => FRUITS.forEach(f => assert.equal(f.prices.length, 12)));
test('самый дешёвый месяц и размах', () => {
  assert.equal(cheapest([5, 3, 9]), 1);
  assert.equal(swing([5, 3, 9]), 3);
});
test('линия проходит через точки месяцев и не выходит за края', () => {
  for (const { prices } of FRUITS) {
    const line = curve(prices), max = Math.max(...prices) / .8;
    prices.forEach((p, m) => assert.ok(Math.abs(line[m * 8 + 4] - p / max) < 1e-9));
    assert.ok(line.every(v => v > 0 && v <= .8 + 1e-9));
  }
});
