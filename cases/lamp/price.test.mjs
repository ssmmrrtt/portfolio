// node --test cases/lamp/price.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT, parse, price, serialize } from './price.js';

test('цена складывается из формы, размера и шнура', () => {
  assert.equal(price({ shape: 'cone', size: 25, cord: 50, count: 1 }).total, 15000);
  assert.equal(price({ shape: 'dome', size: 40, cord: 150, count: 1 }).total, 18000 + 6000 + 2000);
});
test('скидка начинается с трёх штук', () => {
  assert.equal(price({ shape: 'cone', size: 25, cord: 100, count: 2 }).discount, 0);
  assert.equal(price({ shape: 'cone', size: 25, cord: 100, count: 3 }).total, 40500);
});
test('ссылка восстанавливает сборку', () => {
  const c = { shape: 'globe', color: 'moss', size: 55, cord: 180, count: 4 };
  assert.deepEqual(parse('#' + serialize(c)), c);
});
test('испорченная ссылка даёт обычную лампу', () => {
  for (const bad of ['', '#x', '#shape=toString&color=__proto__&size=9999&cord=-1&count=1.5', '#size=41&count='])
    assert.deepEqual(parse(bad), DEFAULT);
});
