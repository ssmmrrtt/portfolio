// node --test cases/stock/model.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GOODS, HORIZON, LEVELS, history, plan, simulate } from './model.js';

test('формула на примере, посчитанном вручную', () => {
  // среднее 10, отклонение 2, срок 4 дня: 1,645 × 2 × 2 = 6,58, вверх до 7
  const p = plan([8, 10, 12], { lead: 4, cycle: 7, z: 1.645 });
  assert.deepEqual(p, { mean: 10, sd: 2, safety: 7, point: 47, size: 70 });
});
test('ровному спросу страховой запас не нужен', () => {
  assert.equal(plan([5, 5, 5], { lead: 9, cycle: 7, z: 2.326 }).safety, 0);
});
test('заказ приходит через срок поставки', () => {
  const r = simulate(Array(6).fill(10), 40, { point: 20, size: 30, lead: 2 });
  assert.deepEqual(r.days.map(d => d.stock), [30, 20, 10, 30, 20, 10]);
  assert.deepEqual(r.orders.map(o => o.day), [1, 4]);
  assert.equal(r.empty, -1);
});
test('без заказов товар кончается, потерянный спрос виден', () => {
  const r = simulate([10, 10, 10], 15, { point: 0, size: 0, lead: 1 }, false);
  assert.equal(r.empty, 1);
  assert.deepEqual(r.days.map(d => d.lost), [0, 5, 10]);
});
test('пустой склад: заказ в первый же день', () => {
  const r = simulate(Array(5).fill(4), 0, { point: 8, size: 20, lead: 2 });
  assert.deepEqual(r.orders[0], { day: 0, size: 28 });
  assert.equal(r.days[2].lost, 0);
});
test('с полным складом правило держит обещанный уровень', () => {
  for (const key of Object.keys(GOODS)) {
    const sales = history(key), p = { ...plan(sales, { lead: 7, cycle: 14, z: LEVELS[3][1] }), lead: 7 };
    const r = simulate(sales.slice(-HORIZON), p.point + p.size, p);
    assert.ok(r.days.filter(d => d.lost).length <= 1, key);
  }
});
