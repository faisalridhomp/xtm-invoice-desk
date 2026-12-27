# XTM Invoice Desk

Free tool to get paid in Tari (XTM): create a shareable payment-request link,
split a bill exactly to the microTari, and keep a local invoice book.
No account, no tracking, nothing leaves your browser except an optional
CoinGecko price lookup you trigger yourself.

Built for the Tari Holiday Builder Contest (User Showcase), judged on real
user activity. Honest metrics: starts at 0 users, no analytics.

## Features
- Invoice link: payee, Tari address (format-validated: base58, single/dual/extended),
  amount, memo, due date — encoded in the URL hash, so no server stores it
- Recipient view with copy buttons and a 3-step wallet checklist
- Bill splitting that sums exactly (remainder distributed in microTari)
- Local invoice book (localStorage) with mark-paid, CSV and JSON export
- Optional USD estimate, manual rate or live CoinGecko fetch
- English / Bahasa Indonesia toggle

## Run / test
Open `index.html` in any browser, or serve the folder statically.
Tests: `node test.mjs` (14 tests, core logic in `core.js`, no dependencies).

## Safety
Address validation is a format check only; your wallet does the final
checksum validation. Always compare the first and last characters of an
address before sending. Tari payments are private and final.

MIT licensed. Not affiliated with Tari Labs.
