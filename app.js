(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var st = { people: ['Ali', 'Sara', 'Ravi'], expenses: [], cur: 0 };
  try {
    if (/^#s=/.test(location.hash)) st = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(3)))));
    else { var s = JSON.parse(localStorage.getItem('splitter')); if (s && s.people) st = s; }
  } catch (_) {}
  // currency is kept by code; older saves and links kept a list position (0 OMR, 1 AED, 2 SAR, 3 INR, 4 USD), and the rupee now opens as AED
  var CODES = [].map.call($('cur').options, function (o) { return o.dataset.code; });
  if (!st.code) st.code = ['OMR', 'AED', 'SAR', 'AED', 'USD'][st.cur || 0] || 'OMR';
  $('cur').selectedIndex = Math.max(0, CODES.indexOf(st.code));
  function dec() { return +$('cur').value; } function code() { return $('cur').options[$('cur').selectedIndex].text; }
  function fmt(m) { return code() + ' ' + (m / Math.pow(10, dec())).toFixed(dec()); }
  function save() { st.code = CODES[$('cur').selectedIndex]; delete st.cur; localStorage.setItem('splitter', JSON.stringify(st)); }
  function render() {
    var pb = $('people'); pb.innerHTML = '';
    st.people.forEach(function (p) { var l = el('label', p + ' '), x = el('button', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + p); x.style.cssText = 'border:0;background:none;cursor:pointer;color:inherit';
      x.onclick = function () { if (st.expenses.some(function (e) { return e.payer === p || e.weights[p]; })) { $('msg').textContent = p + ' is in an expense; delete it first.'; return; } st.people.splice(st.people.indexOf(p), 1); save(); render(); }; l.appendChild(x); pb.appendChild(l); });
    var pay = $('payer'), cur = pay.value; pay.innerHTML = '';
    st.people.forEach(function (p) { var o = el('option', p); o.value = p; pay.appendChild(o); }); if (cur) pay.value = cur;
    var am = $('among'), was = {}; am.querySelectorAll('input').forEach(function (i) { was[i.value] = i.checked; }); am.innerHTML = '';
    var wasW = {}; am.querySelectorAll('input.w').forEach(function (i) { wasW[i.dataset.p] = i.value; });
    st.people.forEach(function (p) {
      var l = el('label'), c = el('input'); c.type = 'checkbox'; c.value = p; c.checked = was[p] !== false; l.appendChild(c); l.appendChild(document.createTextNode(p));
      var w = el('input', null, 'w'); w.type = 'number'; w.min = '0'; w.step = 'any'; w.value = wasW[p] || '1'; w.dataset.p = p; w.hidden = !$('uneven').checked; w.setAttribute('aria-label', 'Shares for ' + p);
      l.appendChild(w); am.appendChild(l);
    });
    ['pFrom', 'pTo'].forEach(function (id, k) { var s2 = $(id), v = s2.value; s2.innerHTML = ''; st.people.forEach(function (p) { var o = el('option', p); o.value = p; s2.appendChild(o); }); if (v) s2.value = v; else if (k === 1 && st.people[1]) s2.value = st.people[1]; });
    var tb = $('list').tBodies[0]; tb.innerHTML = '';
    st.expenses.forEach(function (e, i) {
      var pay = e.kind === 'payment', ws = Object.keys(e.weights), uneven = ws.some(function (p) { return e.weights[p] !== 1; });
      var tr = el('tr', null, pay ? 'payment' : '');
      [pay ? 'Payment' : (e.what || 'Expense') + (e.category ? ' · ' + e.category : ''), fmt(e.amount), pay ? e.payer + ' → ' + ws.join(', ') : e.payer + ' paid', pay ? '' : ws.map(function (p) { return uneven ? p + ' ×' + e.weights[p] : p; }).join(', ')].forEach(function (v) { tr.appendChild(el('td', v)); });
      var td = el('td'), b = el('button', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Delete expense'); b.onclick = function () { st.expenses.splice(i, 1); save(); render(); }; td.appendChild(b); tr.appendChild(td); tb.appendChild(tr);
    });
    var bal = Split.balances(st.people, st.expenses), bb = $('bal').tBodies[0]; bb.innerHTML = '';
    Object.keys(bal).forEach(function (p) { var tr = el('tr'); tr.appendChild(el('td', p)); tr.appendChild(el('td', bal[p] > 0 ? 'gets back ' + fmt(bal[p]) : bal[p] < 0 ? 'owes ' + fmt(-bal[p]) : 'settled', bal[p] > 0 ? 'pos' : bal[p] < 0 ? 'neg' : '')); bb.appendChild(tr); });
    var sum = Split.summary(st.people, st.expenses), sb = $('sum').tBodies[0]; sb.innerHTML = '';
    Object.keys(sum).forEach(function (p) { var tr = el('tr'); [p, fmt(sum[p].paid), fmt(sum[p].share)].forEach(function (v) { tr.appendChild(el('td', v)); }); sb.appendChild(tr); });
    var cats = Split.byCategory(st.expenses), cbx = $('cats').tBodies[0]; cbx.innerHTML = '';
    Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).forEach(function (c) { var tr = el('tr'); tr.appendChild(el('td', c)); tr.appendChild(el('td', fmt(cats[c]))); cbx.appendChild(tr); });
    var ul = $('pay'); ul.innerHTML = '';
    var t = Split.settle(bal);
    t.forEach(function (x) { ul.appendChild(el('li', x.from + ' pays ' + x.to + ' ' + fmt(x.amount))); });
    if (!t.length && st.expenses.length) ul.appendChild(el('li', 'Everyone is settled.'));
  }
  $('addP').onclick = function () { var n = $('person').value.trim(); if (!n || st.people.indexOf(n) !== -1) return; st.people.push(n); $('person').value = ''; save(); render(); };
  $('person').onkeydown = function (e) { if (e.key === 'Enter') $('addP').click(); };
  $('addE').onclick = function () {
    var amt = Math.round(+$('amt').value * Math.pow(10, dec())), w = {};
    $('among').querySelectorAll('input[type=checkbox]:checked').forEach(function (c) {
      var wi = c.parentNode.querySelector('input.w'), wv = $('uneven').checked ? Number(wi.value) : 1;
      if (wv > 0) w[c.value] = wv;
    });
    var err = !(amt > 0) ? 'Enter an amount.' : !Object.keys(w).length ? 'Pick who shared it.' : !$('payer').value ? 'Add people first.' : '';
    $('err').hidden = !err; $('err').textContent = err; if (err) return;
    st.expenses.push({ what: $('what').value.trim(), category: $('cat').value, amount: amt, payer: $('payer').value, weights: w });
    $('what').value = ''; $('amt').value = ''; save(); render();
  };
  $('cur').onchange = function () { save(); render(); };
  $('uneven').onchange = function () { $('among').querySelectorAll('input.w').forEach(function (i) { i.hidden = !$('uneven').checked; }); };
  $('addPay').onclick = function () {
    var amt = Math.round(+$('pAmt').value * Math.pow(10, dec())), f = $('pFrom').value, t2 = $('pTo').value;
    var err = !(amt > 0) ? 'Enter an amount.' : f === t2 ? 'Pick two different people.' : '';
    $('pErr').hidden = !err; $('pErr').textContent = err; if (err) return;
    var wt = {}; wt[t2] = 1;
    st.expenses.push({ kind: 'payment', what: 'Payment', amount: amt, payer: f, weights: wt });
    $('pAmt').value = ''; save(); render();
  };
  $('csv').onclick = function () {
    var a = el('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + Split.toCsv(st.expenses, dec())], { type: 'text/csv' })); a.download = 'expenses.csv'; a.click();
  };
  $('reset').onclick = function () { if (window.confirm && !window.confirm('Delete all expenses?')) return; st.expenses = []; save(); render(); };
  $('share').onclick = function () { var url = location.origin + location.pathname + '#s=' + btoa(unescape(encodeURIComponent(JSON.stringify(st)))); navigator.clipboard.writeText(url).then(function () { $('msg').textContent = 'Link copied. Anyone with it sees these expenses.'; }); };
  $('copyText').onclick = function () { var lines = Split.settle(Split.balances(st.people, st.expenses)).map(function (x) { return x.from + ' → ' + x.to + ': ' + fmt(x.amount); }); navigator.clipboard.writeText(lines.join('\n') || 'All settled').then(function () { $('msg').textContent = 'Summary copied.'; }); };
  render();
})();
