"""Fngyuan Momentum — sandbox entrypoint for predicted-stocks-week-01.

This file is the Python 3.13 program/v1 entrypoint that make.fun runs in
its grading sandbox. That sandbox has no network access and runs with
env_secrets: false, so this entrypoint deliberately does exactly one
thing: copy the bind receipt, PREDICTED.json, from the repository root
(mounted at /bot) to /output/PREDICTED.json, where the grader reads it.
It holds no API keys, opens no sockets, and places no orders.

The actual trading strategy lives outside the sandbox, in the live bot
(node/bot.mjs, with python/main.py as the Python equivalent) running on
our own infrastructure against predicted.gg. The strategy is a
conservative clip approach tuned for the scoring metric, annualized
MPPM(gamma=10) over 252 NYSE trading-day splits. Because gamma=10
punishes daily volatility and left-tail drawdown far more than it
rewards raw upside, the bot keeps exposure small and diversified
instead of chasing concentrated lottery variance:

- Universe: SPY, AAPL, and NVDA — three liquid US names.
- Sizing: roughly 3% of account equity targeted per symbol, reached in
  small $500 market clips rather than one large order.
- Trimming: a $500 clip is sold back when a position drifts above
  roughly 5% of equity, keeping any single name from dominating risk.
- Cadence: poll account, positions, and prices every 300 seconds;
  slow, steady rebalancing beats overtrading under MPPM(gamma=10).
- Tagging: every race order carries mf1.<commit8>.<n> so the
  tagged-share gate (>= 0.80 of accepted orders) is satisfied.

Standard library only, as required by the sandbox.
"""

from __future__ import annotations

import os
from pathlib import Path
import shutil
import sys


def copy_receipt(bot_dir: Path, output_dir: Path) -> Path:
    """Copy PREDICTED.json from the repo root into the output directory."""
    output_dir.mkdir(parents=True, exist_ok=True)
    source = bot_dir / "PREDICTED.json"
    destination = output_dir / "PREDICTED.json"
    shutil.copyfile(source, destination)
    return destination


def main() -> int:
    # The sandbox mounts the repository at /bot and collects results
    # from /output; the env overrides exist only for local testing.
    bot_dir = Path(os.environ.get("MAKEFUN_BOT_DIR", "/bot"))
    output_dir = Path(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"))
    try:
        copy_receipt(bot_dir, output_dir)
    except OSError as exc:
        print(
            f"PREDICTED.json could not be copied from {bot_dir}: {exc}",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
