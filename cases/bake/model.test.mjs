import test from 'node:test';
import assert from 'node:assert/strict';
import { COST, HISTORY, MAX, PRICE, best, outlook, profit } from './model.js';

test('прибыль: лишнее списываем, нехватку не продаём', () => {
  assert.equal(profit(10, 4), 4 * PRICE - 10 * COST);
  assert.equal(profit(4, 10), 4 * (PRICE - COST));
});
test('при ровном спросе печём ровно спрос', () => assert.equal(best([20, 20, 20]), 20));
test('лучшее число совпадает с формулой критической доли', () => {
  // классический ответ: наименьшее n, при котором доля дней со спросом до n не меньше (цена − затраты) / цена
  for (const days of HISTORY) {
    const sorted = [...days].sort((a, b) => a - b), rank = Math.ceil(days.length * (PRICE - COST) / PRICE);
    assert.equal(best(days), sorted[rank - 1]);
    assert.ok(Math.max(...days) <= MAX);
  }
});
test('прогноз считает дни с нехваткой', () => {
  const o = outlook(5, [3, 5, 8]);
  assert.ok(Math.abs(o.profit - (13 * PRICE / 3 - 5 * COST)) < 1e-6);
  assert.ok(Math.abs(o.sold - 13 / 3) < 1e-9);
  assert.equal(o.short, 1);
});
