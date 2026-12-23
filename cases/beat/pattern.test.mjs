// node --test cases/beat/pattern.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, STEPS, TRACKS, decode, encode } from './pattern.js';

test('ритм переживает упаковку в ссылку', () => {
  for (const p of Object.values(PRESETS)) {
    const s = decode(p);
    assert.equal(s.grid.length, TRACKS.length);
    assert.ok(s.grid.every(r => r.length === STEPS));
    assert.equal(encode(s), p);
  }
});
test('первый шаг это старший бит', () => {
  assert.deepEqual(decode('8001.0000.0000.0000.0000.120').grid[0], [1, ...Array(14).fill(0), 1]);
});
test('испорченная ссылка отклоняется', () => {
  for (const bad of ['', 'x', '8888.0808.0000.2222.124', '8888.0808.0000.2222.2a2a.999', '8888.0808.0000.2222.zzzz.120', '8888.0808.0000.2222.2a2a.120<'])
    assert.equal(decode(bad), null);
});
