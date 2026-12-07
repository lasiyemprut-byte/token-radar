[![Token Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/c/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/lasiyemprut-byte/token-radar/rank.svg)](https://make.fun/c/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/lasiyemprut-byte/token-radar/reward.svg)](https://make.fun/c/token-radar-01)

# Token Radar

A token launch radar for the [make.fun](https://make.fun/c/token-radar-01) bounty
**“Build the best token launch radar”** (`token-radar-01`).

It reads a frozen snapshot of every protocol DefiLlama tracks, finds the ones that
record no token yet, ranks them by what their launch would be worth, and shows a
reader how to farm each one — on a static dashboard with no network.

## What it does

`main.ts` (Node 22, standard library only) reads `input/snapshot.json` and writes:

- `board.json` — 201 ranked rows: all 40 watchlist protocols plus 161 more pre-token
  protocols the watchlist leaves out, each with an implied value, a signal confidence,
  and an 8-step farm plan (9 steps when the row's signal is thin).
- `dashboard/` — a static page (search, category / chain / minimum-TVL / watchlist-only
  filters, sortable board, a detail view per protocol, a live-token view set aside).
- `screenshots/` — the board, a protocol's detail view, and a filtered view, all taken
  from this dashboard.
- `dossier.json` — built with the vendored `vendor/makefun-board.ts`, exactly as the
  scorer rebuilds it.

## The model (radar-3)

```
implied = round( tvl_usd × category_multiple
                 × (1 + clamp(change_7d, -60, 120) / 100 × 0.5)
                 × (0.55 + ln(1 + min(age_days, 1095)) / ln(1096) × 0.45) )
```

- **category_multiple** is not a hand-picked constant: it is the median market-cap/TVL
  of the live-token protocols in the same category in this very snapshot (at least 3
  live comps, else the global median of 0.2227), clamped to 0.05–1.0. The dashboard
  prints the whole table, multiple and comp count, so the number is checkable.
- **Maturity** uses log age: surviving a month with no token already proves more than a
  day, and the difference between three years and four is small. An unlisted age uses
  180 days, stated, not hidden.
- **Signal confidence** scores 0–1 how much a row's own figures support its value:
  half for completeness (a seven-day change, a listing date, a category, a chain),
  0.3 for log TVL depth from the $5M floor to $1B, 0.2 for a weekly move inside the
  clamp. A row under 0.6 is thin, and its farm plan gains one caution step naming the
  figures that are missing. The score never changes the ranking.
- **Rankable** means pre-token and not a wrapped, staked or bridged product of a token
  that already trades, not an exchange, not a versioned pool — the same exclusion the
  watchlist itself applies. The page recomputes every row from the same figures, so the
  screenshots and `board.json` agree to the dollar.

Implied value is this entry's own claim from the snapshot's figures. It does not
predict whether or when a token is issued, and farming never guarantees an airdrop.

## Run it

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

Then open `out/dashboard/index.html`. Two runs write the same bytes.

## Layout

```
main.ts                  the program: snapshot in, board + dashboard + dossier out
lib/model.ts             the radar-3 model, the board, the farm plans
lib/confidence.ts        the signal confidence behind each row, and its caution step
vendor/makefun-board.ts  make.fun's dossier library, byte for byte from the kit
dashboard/               index.html, app.css, app.js — the static page, no network
screenshots/             board, detail view, filtered view (from this dashboard)
```

## License

MIT. See [LICENSE](LICENSE).
