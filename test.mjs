import assert from 'node:assert';
import { createRequire } from 'node:module';
const D = createRequire(import.meta.url)('./core.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

const DUAL = '12HUdWiAEyeYcVg32uZ97eREs3CRPLNe93MSiks5BhxiriMa2ubTeK3YWoLHrZcAJo8mFGw2bNVNLwoW55QE5erM9iu';

t('dual address accepted', () => { const v = D.validateAddress(DUAL); assert.equal(v.ok, true); assert.equal(v.kind, 'dual'); });
t('bad charset rejected', () => assert.equal(D.validateAddress('0OIl' + DUAL.slice(4)).ok, false));
t('short rejected', () => assert.equal(D.validateAddress('12abc').reason, 'too-short'));
t('empty rejected', () => assert.equal(D.validateAddress('  ').reason, 'empty'));
t('amount comma decimal + micro rounding', () => assert.equal(D.cleanAmount('1,2345678'), 1.234568));
t('amount zero/negative rejected', () => { assert.equal(D.cleanAmount(0), null); assert.equal(D.cleanAmount(-5), null); });
t('split sums exactly', () => { const s = D.splitBill(100, 3); assert.equal(Math.round(s.reduce((a, b) => a + b, 0) * 1e6), 100e6); assert.deepEqual(s, [33.333334, 33.333333, 33.333333]); });
t('split invalid', () => assert.equal(D.splitBill(10, 0), null));
t('invoice roundtrip via share code', () => {
  const inv = D.makeInvoice({ payee: 'Sari — kopi robusta', address: DUAL, amount: 250000, memo: 'Panen Desember, 10 kg', due: '2027-01-15' });
  const back = D.decodeInvoice(D.encodeInvoice(inv));
  assert.equal(back.payee, inv.payee); assert.equal(back.amount, 250000); assert.equal(back.address, DUAL);
});
t('tampered share code rejected', () => assert.equal(D.decodeInvoice('aGVsbG8'), null));
t('invoice bad address throws', () => assert.throws(() => D.makeInvoice({ address: 'nope', amount: 1 })));
t('csv escapes commas/quotes', () => {
  const csv = D.invoicesToCsv([{ id: 'a', payee: 'A, "B"', address: DUAL, amount: 1, memo: 'x,y', due: '', created: '2026-12-27' }]);
  assert.ok(csv.includes('"A, ""B"""')); assert.ok(csv.includes('"x,y"'));
});
t('usd value', () => assert.equal(D.usdValue(1000000, 0.00046), 460));
t('usd invalid rate', () => assert.equal(D.usdValue(10, 0), null));

console.log(n + '/' + n + ' tests passed');
