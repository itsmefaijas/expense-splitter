(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var st = { people: ['Ali', 'Sara', 'Ravi'], expenses: [], cur: 0 };
  try {
    if (/^#s=/.test(location.hash)) st = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(3)))));
    else { var s = JSON.parse(localStorage.getItem('splitter')); if (s && s.people) st = s; }
  } catch (_) {}
  $('cur').selectedIndex = st.cur || 0;
  function dec() { return +$('cur').value; } function code() { return $('cur').options[$('cur').selectedIndex].text; }
  function fmt(m) { return code() + ' ' + (m / Math.pow(10, dec())).toFixed(dec()); }
  function save() { st.cur = $('cur').selectedIndex; localStorage.setItem('splitter', JSON.stringify(st)); }
  function render() {
    var pb = $('people'); pb.innerHTML = '';
    st.people.forEach(function (p) { var l = el('label', p + ' '), x = el('button', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + p); x.style.cssText = 'border:0;background:none;cursor:pointer;color:inherit';
      x.onclick = function () { if (st.expenses.some(function (e) { return e.payer === p || e.weights[p]; })) { $('msg').textContent = p + ' is in an expense; delete it first.'; return; } st.people.splice(st.people.indexOf(p), 1); save(); render(); }; l.appendChild(x); pb.appendChild(l); });
    var pay = $('payer'), cur = pay.value; pay.innerHTML = '';
    st.people.forEach(function (p) { var o = el('option', p); o.value = p; pay.appendChild(o); }); if (cur) pay.value = cur;
    var am = $('among'), was = {}; am.querySelectorAll('input').forEach(function (i) { was[i.value] = i.checked; }); am.innerHTML = '';
    st.people.forEach(function (p) { var l = el('label'), c = el('input'); c.type = 'checkbox'; c.value = p; c.checked = was[p] !== false; l.appendChild(c); l.appendChild(document.createTextNode(p)); am.appendChild(l); });
    var tb = $('list').tBodies[0]; tb.innerHTML = '';
    st.expenses.forEach(function (e, i) {
      var tr = el('tr'); [e.what || 'Expense', fmt(e.amount), e.payer + ' paid', Object.keys(e.weights).join(', ')].forEach(function (v) { tr.appendChild(el('td', v)); });
      var td = el('td'), b = el('button', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Delete expense'); b.onclick = function () { st.expenses.splice(i, 1); save(); render(); }; td.appendChild(b); tr.appendChild(td); tb.appendChild(tr);
    });
    var bal = Split.balances(st.people, st.expenses), bb = $('bal').tBodies[0]; bb.innerHTML = '';
    Object.keys(bal).forEach(function (p) { var tr = el('tr'); tr.appendChild(el('td', p)); tr.appendChild(el('td', bal[p] > 0 ? 'gets back ' + fmt(bal[p]) : bal[p] < 0 ? 'owes ' + fmt(-bal[p]) : 'settled', bal[p] > 0 ? 'pos' : bal[p] < 0 ? 'neg' : '')); bb.appendChild(tr); });
    var ul = $('pay'); ul.innerHTML = '';
    var t = Split.settle(bal);
    t.forEach(function (x) { ul.appendChild(el('li', x.from + ' pays ' + x.to + ' ' + fmt(x.amount))); });
    if (!t.length && st.expenses.length) ul.appendChild(el('li', 'Everyone is settled.'));
  }
  $('addP').onclick = function () { var n = $('person').value.trim(); if (!n || st.people.indexOf(n) !== -1) return; st.people.push(n); $('person').value = ''; save(); render(); };
  $('person').onkeydown = function (e) { if (e.key === 'Enter') $('addP').click(); };
  $('addE').onclick = function () {
    var amt = Math.round(+$('amt').value * Math.pow(10, dec())), w = {};
    $('among').querySelectorAll('input:checked').forEach(function (c) { w[c.value] = 1; });
    var err = !(amt > 0) ? 'Enter an amount.' : !Object.keys(w).length ? 'Pick who shared it.' : !$('payer').value ? 'Add people first.' : '';
    $('err').hidden = !err; $('err').textContent = err; if (err) return;
    st.expenses.push({ what: $('what').value.trim(), amount: amt, payer: $('payer').value, weights: w });
    $('what').value = ''; $('amt').value = ''; save(); render();
  };
  $('cur').onchange = function () { save(); render(); };
  $('reset').onclick = function () { if (window.confirm && !window.confirm('Delete all expenses?')) return; st.expenses = []; save(); render(); };
  $('share').onclick = function () { var url = location.origin + location.pathname + '#s=' + btoa(unescape(encodeURIComponent(JSON.stringify(st)))); navigator.clipboard.writeText(url).then(function () { $('msg').textContent = 'Link copied. Anyone with it sees these expenses.'; }); };
  $('copyText').onclick = function () { var lines = Split.settle(Split.balances(st.people, st.expenses)).map(function (x) { return x.from + ' → ' + x.to + ': ' + fmt(x.amount); }); navigator.clipboard.writeText(lines.join('\n') || 'All settled').then(function () { $('msg').textContent = 'Summary copied.'; }); };
  render();
})();
