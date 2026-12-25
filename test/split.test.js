const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../split.js');

test('shares add up exactly', () => {
  const s = S.shares(10000, { A: 1, B: 1, C: 1 });
  assert.equal(s.A + s.B + s.C, 10000);
  assert.deepEqual(Object.values(s).sort(), [3333, 3333, 3334]);
  assert.deepEqual(S.shares(900, { A: 2, B: 1 }), { A: 600, B: 300 });
  assert.deepEqual(S.shares(100, { A: 0, B: 1 }), { B: 100 });
});

test('balances and settlement', () => {
  const people = ['Ali', 'Sara', 'Ravi'];
  const ex = [
    { payer: 'Ali', amount: 30000, weights: { Ali: 1, Sara: 1, Ravi: 1 } },
    { payer: 'Sara', amount: 6000, weights: { Sara: 1, Ravi: 1 } }
  ];
  const b = S.balances(people, ex);
  assert.deepEqual(b, { Ali: 20000, Sara: -7000, Ravi: -13000 });
  assert.equal(Object.values(b).reduce((a, x) => a + x, 0), 0);
  const t = S.settle(b);
  assert.deepEqual(t, [{ from: 'Ravi', to: 'Ali', amount: 13000 }, { from: 'Sara', to: 'Ali', amount: 7000 }]);
});

test('settlement never needs more than n-1 payments', () => {
  const b = { A: 500, B: 300, C: -200, D: -600 };
  const t = S.settle(b);
  assert.ok(t.length <= 3);
  const net = { A: 0, B: 0, C: 0, D: 0 };
  t.forEach(x => { net[x.from] += x.amount; net[x.to] -= x.amount; });
  for (const k in b) assert.equal(net[k] + b[k], 0);
});
