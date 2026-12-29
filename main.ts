// Fngyuan Momentum — conservative clip strategy for predicted-stocks-week-01.
// Authored for this entry: small diversified clips, low exposure, steady MPPM(gamma=10) over lottery variance.
// Sandbox entrypoint (program/v1, Node 22, standard library only).
// Copies PREDICTED.json from the repository root (/bot) to /output/PREDICTED.json.
// Live trading runs on your own infrastructure using node/bot.mjs;
// this sandbox runs with no network and env_secrets: false.
//
// Strategy (live bot, node/bot.mjs): small diversified $500 clips in
// SPY/AAPL/NVDA toward a ~3% of equity target per symbol, trimming back
// when a position exceeds ~5% of equity. Polling every 300s and keeping
// exposure low is deliberate: scoring is annualized MPPM(gamma=10), which
// heavily penalizes volatility and left-tail drawdown, so steady
// risk-adjusted return beats concentrated lottery variance. Every race
// order is tagged mf1.<commit8>.<n> for the tagged-share gate.

import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'PREDICTED.json'), join(OUTPUT_DIR, 'PREDICTED.json'));
} catch (err) {
  console.error(`PREDICTED.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
