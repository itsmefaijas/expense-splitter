/* Expense splitting in integer minor units. Browser: window.Split. Node: require('./split.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Split = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /**
   * Shares of an amount. weights: { person: weight }. Leftover minor units go to the largest
   * remainders first, so the shares always add up exactly to the amount.
   */
  function shares(amount, weights) {
    var people = Object.keys(weights).filter(function (p) { return weights[p] > 0; });
    var total = people.reduce(function (a, p) { return a + weights[p]; }, 0), out = {};
    if (!total) return out;
    var given = 0, rem = [];
    people.forEach(function (p) { var exact = amount * weights[p] / total, f = Math.floor(exact); out[p] = f; given += f; rem.push([p, exact - f]); });
    rem.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
    for (var i = 0; given < amount; i++, given++) out[rem[i % rem.length][0]]++;
    return out;
  }
  /** expenses: [{ payer, amount (minor), weights: { person: w } }] -> net balance per person (+ is owed money) */
  function balances(people, expenses) {
    var b = {}; people.forEach(function (p) { b[p] = 0; });
    expenses.forEach(function (e) {
      if (!(e.payer in b)) b[e.payer] = 0;
      b[e.payer] += e.amount;
      var s = shares(e.amount, e.weights);
      Object.keys(s).forEach(function (p) { b[p] = (b[p] || 0) - s[p]; });
    });
    return b;
  }
  /** Fewest-steps settlement by matching the biggest debtor with the biggest creditor. */
  function settle(bal) {
    var cr = [], dr = [], out = [];
    Object.keys(bal).forEach(function (p) { if (bal[p] > 0) cr.push([p, bal[p]]); else if (bal[p] < 0) dr.push([p, -bal[p]]); });
    while (cr.length && dr.length) {
      cr.sort(function (a, b) { return b[1] - a[1]; }); dr.sort(function (a, b) { return b[1] - a[1]; });
      var c = cr[0], d = dr[0], x = Math.min(c[1], d[1]);
      out.push({ from: d[0], to: c[0], amount: x });
      c[1] -= x; d[1] -= x;
      if (!c[1]) cr.shift(); if (!d[1]) dr.shift();
    }
    return out;
  }

  /** Per person: total paid, fair share of costs, and payments made or received (kind 'payment' rows). */
  function summary(people, expenses) {
    var out = {};
    people.forEach(function (p) { out[p] = { paid: 0, share: 0, sent: 0, received: 0 }; });
    expenses.forEach(function (e) {
      if (!out[e.payer]) out[e.payer] = { paid: 0, share: 0, sent: 0, received: 0 };
      var s = shares(e.amount, e.weights);
      if (e.kind === 'payment') {
        out[e.payer].sent += e.amount;
        Object.keys(s).forEach(function (p) { if (!out[p]) out[p] = { paid: 0, share: 0, sent: 0, received: 0 }; out[p].received += s[p]; });
      } else {
        out[e.payer].paid += e.amount;
        Object.keys(s).forEach(function (p) { if (!out[p]) out[p] = { paid: 0, share: 0, sent: 0, received: 0 }; out[p].share += s[p]; });
      }
    });
    return out;
  }

  /** Spending per category (payments between people are left out). */
  function byCategory(expenses) {
    var out = {};
    expenses.forEach(function (e) { if (e.kind === 'payment') return; var c = e.category || 'Other'; out[c] = (out[c] || 0) + e.amount; });
    return out;
  }

  /** Expenses as CSV rows (amounts in minor units are converted with `decimals`). */
  function toCsv(expenses, decimals) {
    var q = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var f = function (m) { return (m / Math.pow(10, decimals)).toFixed(decimals); };
    return ['type,what,category,amount,paid_by,shared_by'].concat(expenses.map(function (e) {
      var s = shares(e.amount, e.weights);
      return [e.kind === 'payment' ? 'payment' : 'expense', e.what || '', e.category || '', f(e.amount), e.payer,
        Object.keys(s).map(function (p) { return p + ' ' + f(s[p]); }).join('; ')].map(q).join(',');
    })).join('\n');
  }

  return { shares: shares, balances: balances, settle: settle, summary: summary, byCategory: byCategory, toCsv: toCsv };
});
