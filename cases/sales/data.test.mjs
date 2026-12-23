// node --test cases/sales/data.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { EXAMPLES, QUERIES, SCHEMA, rows } from './data.js';

const vendor = fileURLToPath(new URL('../../assets/vendor/', import.meta.url));
const SQL = await createRequire(import.meta.url)(vendor + 'sql-wasm.js')({ locateFile: f => vendor + f });
const db = new SQL.Database(), data = [...rows()];
db.run(SCHEMA);
const insert = db.prepare('insert into sales values (?, ?, ?, ?, ?, ?)');
data.forEach(r => insert.run(r));
const run = sql => db.exec(sql)[0].values;
const total = keep => data.filter(keep).reduce((s, r) => s + r[4], 0);

test('данные полные и одинаковые при каждом запуске', () => {
  assert.equal(data.length, 7300);
  assert.deepEqual([...rows()], data);
  assert.deepEqual([data[0][0], data.at(-1)[0]], ['2025-01-01', '2025-12-31']);
});
test('SQL совпадает с подсчётом в обход базы', () => {
  assert.equal(run(QUERIES.kpi({}))[0][0], total(() => true));
  const f = { city: 'Алматы', category: 'Кофе' }, expected = total(r => r[1] === 'Алматы' && r[2] === 'Кофе');
  assert.equal(run(QUERIES.kpi(f))[0][0], expected);
  assert.equal(run(QUERIES.months(f)).reduce((s, r) => s + r[1], 0), expected);
});
test('график по городам не прячет соседей, когда город выбран', () => {
  assert.equal(run(QUERIES.city({ city: 'Алматы', category: 'Кофе' })).length, 4);
  assert.equal(run(QUERIES.category({ city: 'Алматы', category: 'Кофе' })).length, 5);
});
test('примеры выполняются', () => {
  assert.equal(run(EXAMPLES.margin).length, 5);
  const growth = run(EXAMPLES.growth);
  assert.equal(growth.length, 12);
  assert.equal(growth[0][2], null);
});
