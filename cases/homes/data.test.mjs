import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { HOMES, SCHEMA, build } from './data.js';

const vendor = fileURLToPath(new URL('../../assets/vendor/', import.meta.url));
const SQL = await createRequire(import.meta.url)(vendor + 'sql-wasm.js')({ locateFile: f => vendor + f });
const db = new SQL.Database();
db.run(SCHEMA);
for (const h of HOMES) db.run('insert into homes values (?,?,?,?,?,?,?)', h);
const ask = f => { const { sql, params } = build({ max: 999, rooms: 0, district: '', sort: 'price', ...f }); return db.exec(sql, params)[0]?.values ?? []; };

test('без фильтров видны все квартиры по возрастанию цены', () => {
  const prices = ask({}).map(r => r[3]);
  assert.equal(prices.length, HOMES.length);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
});
test('фильтры складываются, кнопка 3 означает три и больше', () => {
  assert.ok(ask({ max: 50, rooms: 2 }).every(r => r[3] <= 50 && r[1] === 2));
  assert.deepEqual(ask({ rooms: 3 }).map(r => r[1]).sort(), [3, 3, 4]);
  assert.equal(ask({ max: 1 }).length, 0);
});
test('сравнение с районом не зависит от фильтра', () => {
  const all = Object.fromEntries(ask({}).map(r => [r[0], r[7]]));
  for (const r of ask({ max: 45, rooms: 1 })) assert.equal(r[7], all[r[0]]);
});
test('значения уходят параметрами, а не текстом запроса', () => {
  assert.equal(ask({ district: "x' or 1=1 --" }).length, 0);
});
