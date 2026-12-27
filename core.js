// XTM Invoice Desk core logic. No dependencies, runs in browser and Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.XtmDesk = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const B58 = /^[1-9A-HJ-NP-Za-km-z]+$/;

  // Tari base-layer addresses: base58, single-key ~45+ chars, dual-key ~88 chars,
  // longer when a memo/payment-id is embedded. This is a format check only;
  // the wallet remains the final validator (checksum included).
  function validateAddress(addr) {
    const a = String(addr || '').trim();
    if (!a) return { ok: false, reason: 'empty' };
    if (!B58.test(a)) return { ok: false, reason: 'charset' };
    if (a.length < 45) return { ok: false, reason: 'too-short' };
    if (a.length > 220) return { ok: false, reason: 'too-long' };
    const kind = a.length >= 80 && a.length <= 95 ? 'dual' : (a.length < 60 ? 'single' : 'extended');
    return { ok: true, kind, address: a };
  }

  function cleanAmount(v) {
    const n = Number(String(v).replace(/,/g, '.'));
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.round(n * 1e6) / 1e6; // XTM has 6 decimal places (microTari)
  }

  function fmtXtm(n) {
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: 6 }) + ' XTM';
  }

  function splitBill(total, people) {
    const t = cleanAmount(total);
    const p = Math.floor(Number(people));
    if (t === null || !Number.isFinite(p) || p < 1 || p > 1000) return null;
    const micro = Math.round(t * 1e6);
    const base = Math.floor(micro / p);
    const rem = micro - base * p;
    const shares = [];
    for (let i = 0; i < p; i++) shares.push((base + (i < rem ? 1 : 0)) / 1e6);
    return shares;
  }

  function makeInvoice(fields) {
    const v = validateAddress(fields.address);
    if (!v.ok) throw new Error('address:' + v.reason);
    const amount = cleanAmount(fields.amount);
    if (amount === null) throw new Error('amount');
    return {
      v: 1,
      id: fields.id || ('inv-' + Date.now().toString(36)),
      payee: String(fields.payee || '').slice(0, 80),
      address: v.address,
      amount,
      memo: String(fields.memo || '').slice(0, 200),
      due: String(fields.due || '').slice(0, 10),
      created: new Date().toISOString().slice(0, 10),
    };
  }

  function encodeInvoice(inv) {
    const json = JSON.stringify(inv);
    const b64 = typeof Buffer !== 'undefined'
      ? Buffer.from(json, 'utf8').toString('base64')
      : btoa(unescape(encodeURIComponent(json)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeInvoice(s) {
    try {
      const b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
      const json = typeof Buffer !== 'undefined'
        ? Buffer.from(b64, 'base64').toString('utf8')
        : decodeURIComponent(escape(atob(b64)));
      const inv = JSON.parse(json);
      if (!inv || inv.v !== 1) return null;
      return makeInvoice(inv);
    } catch (e) { return null; }
  }

  function csvEscape(s) {
    const v = String(s == null ? '' : s);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }

  function invoicesToCsv(list) {
    const rows = [['id', 'payee', 'address', 'amount_xtm', 'memo', 'due', 'created', 'status']];
    for (const i of list) rows.push([i.id, i.payee, i.address, i.amount, i.memo, i.due, i.created, i.status || 'open']);
    return rows.map(r => r.map(csvEscape).join(',')).join('\n') + '\n';
  }

  function usdValue(amountXtm, rateUsd) {
    const a = cleanAmount(amountXtm); const r = Number(rateUsd);
    if (a === null || !Number.isFinite(r) || r <= 0) return null;
    return Math.round(a * r * 100) / 100;
  }

  return { validateAddress, cleanAmount, fmtXtm, splitBill, makeInvoice, encodeInvoice, decodeInvoice, invoicesToCsv, usdValue };
});
