'use strict';
const D = window.XtmDesk;
const $ = id => document.getElementById(id);
const I18N = {
  en: { payTitle:'Payment request', addrLabel:'Send XTM to this Tari address', copy:'Copy', amountLabel:'Amount',
    step1:'Open your Tari wallet (Aurora / Tari Universe) and choose Send.',
    step2:'Paste the address and amount above. Add the memo as the payment message so the payee knows which invoice it settles.',
    step3:'Double-check the first and last 6 characters of the address before confirming. Tari payments are private and final.',
    makeOwn:'Make your own invoice link', createTitle:'Create an invoice', payee:'Your name / shop',
    yourAddr:'Your Tari (XTM) address', amount:'Amount (XTM)', memo:'Memo / what is it for', due:'Due date (optional)',
    rate:'XTM price in USD (optional, for the estimate)', fetchRate:'Fetch live price', makeLink:'Make shareable invoice link',
    shareLabel:'Send this link to whoever pays you', splitTitle:'Split a bill', total:'Total (XTM)', people:'People', split:'Split',
    bookTitle:'Your invoice book (this browser only)',
    honest:'Honest metrics: this page has no analytics and starts at 0 users. If it helps you get paid, tell the Tari community.' },
  id: { payTitle:'Permintaan pembayaran', addrLabel:'Kirim XTM ke alamat Tari ini', copy:'Salin', amountLabel:'Jumlah',
    step1:'Buka wallet Tari kamu (Aurora / Tari Universe), pilih Kirim.',
    step2:'Tempel alamat dan jumlah di atas. Isi memo sebagai pesan pembayaran biar penerima tahu invoice mana yang dibayar.',
    step3:'Cek ulang 6 karakter pertama dan terakhir alamat sebelum konfirmasi. Pembayaran Tari privat dan final.',
    makeOwn:'Buat link invoice kamu sendiri', createTitle:'Buat invoice', payee:'Nama / tokomu',
    yourAddr:'Alamat Tari (XTM) kamu', amount:'Jumlah (XTM)', memo:'Memo / untuk apa', due:'Jatuh tempo (opsional)',
    rate:'Harga XTM dalam USD (opsional, buat perkiraan)', fetchRate:'Ambil harga live', makeLink:'Buat link invoice',
    shareLabel:'Kirim link ini ke yang membayar kamu', splitTitle:'Bagi tagihan', total:'Total (XTM)', people:'Orang', split:'Bagi',
    bookTitle:'Buku invoice kamu (browser ini saja)',
    honest:'Metrik jujur: halaman ini tanpa analytics dan mulai dari 0 user. Kalau membantu kamu dibayar, ceritakan ke komunitas Tari.' },
};
let lang = 'en';
function applyLang() {
  document.querySelectorAll('[data-i]').forEach(el => { const k = el.dataset.i; if (I18N[lang][k]) el.textContent = I18N[lang][k]; });
  $('langBtn').textContent = lang === 'en' ? 'Bahasa Indonesia' : 'English';
}
$('langBtn').onclick = () => { lang = lang === 'en' ? 'id' : 'en'; applyLang(); };

async function copyText(t, btn) {
  try { await navigator.clipboard.writeText(t); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  const old = btn.textContent; btn.textContent = '✓'; setTimeout(() => btn.textContent = old, 1200);
}

// Recipient view from #inv=<code>
function showInvoiceFromHash() {
  const m = location.hash.match(/inv=([A-Za-z0-9_-]+)/);
  if (!m) return false;
  const inv = D.decodeInvoice(m[1]);
  if (!inv) return false;
  $('payView').hidden = false;
  $('paySummary').textContent = (inv.payee ? inv.payee + ' — ' : '') + D.fmtXtm(inv.amount);
  $('payMemo').textContent = [inv.memo, inv.due ? 'Due ' + inv.due : ''].filter(Boolean).join(' · ');
  $('payAddr').textContent = inv.address;
  $('payAmount').textContent = D.fmtXtm(inv.amount);
  $('copyAddr').onclick = e => copyText(inv.address, e.target);
  $('copyAmount').onclick = e => copyText(String(inv.amount), e.target);
  return true;
}
$('makeOwn').onclick = e => { e.preventDefault(); history.replaceState(null, '', location.pathname); $('payView').hidden = true; };

// Address hint + USD estimate
$('address').addEventListener('input', () => {
  const v = D.validateAddress($('address').value);
  $('addrHint').textContent = !$('address').value ? '' : v.ok
    ? '✓ ' + v.kind + '-key Tari address format'
    : '✗ ' + ({ empty:'', charset:'contains characters Tari addresses never use (0, O, I, l)', 'too-short':'too short for a Tari address', 'too-long':'too long' }[v.reason] || v.reason);
});
function updateUsd() {
  const usd = D.usdValue($('amount').value, $('rate').value);
  $('usdEst').textContent = usd === null ? '' : '≈ $' + usd.toLocaleString('en-US', { minimumFractionDigits: 2 });
}
$('amount').addEventListener('input', updateUsd);
$('rate').addEventListener('input', updateUsd);
$('fetchRate').onclick = async () => {
  $('rateHint').textContent = '…';
  try {
    const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=tari&vs_currencies=usd');
    const j = await r.json();
    const p = j && j.tari && j.tari.usd;
    if (!p) throw new Error('no price');
    $('rate').value = p; $('rateHint').textContent = 'CoinGecko, ' + new Date().toLocaleTimeString(); updateUsd();
  } catch (e) { $('rateHint').textContent = 'Live price unavailable, type it manually.'; }
};

// Invoice book (localStorage)
const KEY = 'xtm-invoice-book';
const loadBook = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
const saveBook = b => localStorage.setItem(KEY, JSON.stringify(b));
function renderBook() {
  const book = loadBook(); const ul = $('book'); ul.innerHTML = '';
  if (!book.length) { ul.innerHTML = '<li class="note">No invoices yet.</li>'; return; }
  book.forEach((inv, i) => {
    const li = document.createElement('li');
    li.textContent = `${inv.created} · ${inv.payee || '—'} · ${D.fmtXtm(inv.amount)} · ${inv.memo || ''} · ${inv.status || 'open'} `;
    const b = document.createElement('button'); b.textContent = inv.status === 'paid' ? 'Reopen' : 'Mark paid';
    b.onclick = () => { book[i].status = inv.status === 'paid' ? 'open' : 'paid'; saveBook(book); renderBook(); };
    li.appendChild(b); ul.appendChild(li);
  });
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
$('exportCsv').onclick = () => download('xtm-invoices.csv', D.invoicesToCsv(loadBook()), 'text/csv');
$('exportJson').onclick = () => download('xtm-invoices.json', JSON.stringify(loadBook(), null, 2), 'application/json');

$('invForm').addEventListener('submit', e => {
  e.preventDefault(); $('formErr').textContent = '';
  try {
    const inv = D.makeInvoice({ payee: $('payee').value, address: $('address').value, amount: $('amount').value, memo: $('memo').value, due: $('due').value });
    const link = location.origin + location.pathname + '#inv=' + D.encodeInvoice(inv);
    $('shareLink').value = link; $('shareBox').hidden = false;
    const book = loadBook(); book.unshift({ ...inv, status: 'open' }); saveBook(book); renderBook();
  } catch (err) {
    $('formErr').textContent = String(err.message).startsWith('address')
      ? 'That does not look like a Tari address. Copy it fresh from your wallet.'
      : 'Enter an amount above zero.';
  }
});
$('copyShare').onclick = e => copyText($('shareLink').value, e.target);

$('splitBtn').onclick = () => {
  const shares = D.splitBill($('splitTotal').value, $('splitPeople').value);
  $('splitOut').innerHTML = shares
    ? shares.map((s, i) => `<li>Person ${i + 1}: ${D.fmtXtm(s)}</li>`).join('')
    : '<li class="err">Enter a total above zero and at least 1 person.</li>';
};

$('exampleBtn').onclick = () => {
  $('payee').value = 'Sari Coffee, Lemong'; $('amount').value = '250000';
  $('memo').value = '10 kg robusta, December harvest'; $('address').focus();
};

applyLang(); renderBook(); showInvoiceFromHash();
