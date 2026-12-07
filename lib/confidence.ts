// Token Radar's signal confidence, model radar-3: how much a row's own snapshot figures
// support its implied value.
//
// An implied value is only as good as the figures behind it. A row whose snapshot records
// every input, whose TVL is deep enough for the category multiple to mean something, and
// whose seven-day move sits inside the model's clamp is a strong signal; a row built on a
// stand-in age, a missing weekly change, or a move clamped at the edge is thin, and the farm
// plan says so instead of hiding it.
//
// The score is a weighted sum, always between 0 and 1:
//
//   completeness  0.50  one quarter each for a seven-day change, a listing date, a category
//                       and at least one chain on the record
//   depth         0.30  log TVL from the $5M floor (0) to $1B (1): deeper books carry the
//                       multiple better than shallow ones
//   growth trust  0.20  1 when the weekly move is recorded inside the clamp, 1/2 when it is
//                       missing, 0 when it sits on the clamp's edge and the true move is unknown
//
// Rows below 0.6 are thin: their farm plan gains one caution step naming exactly which
// figures are missing, so the reader checks the protocol's own pages before committing
// capital. The score never changes the ranking: it only says how far to trust it.

/** How much a row's figures can be trusted, and which figures are missing. */
export interface SignalConfidence {
  score: number;
  gaps: string[];
}

/** Below this score a row is thin and its farm plan carries a caution step. */
export const CONFIDENCE_THIN_BELOW = 0.6;

const FLOOR_TVL_USD = 5_000_000;
const DEEP_TVL_USD = 1_000_000_000;
const GROWTH_EDGE_LOW = -60;
const GROWTH_EDGE_HIGH = 120;

/** log10 of a positive number, else 0. */
function log10(value: number): number {
  return value > 0 ? Math.log(value) / Math.LN10 : 0;
}

/**
 * The confidence of one protocol's row, from the snapshot figures alone: no name is
 * special-cased, and a missing figure lowers the score instead of being silently filled.
 */
export function confidenceFor(
  tvlUsd: number,
  change7d: number | null,
  ageDays: number | null,
  category: string | null,
  chains: string[],
): SignalConfidence {
  const gaps: string[] = [];
  let complete = 0;
  if (change7d !== null) complete += 1;
  else gaps.push('no seven-day change');
  if (ageDays !== null) complete += 1;
  else gaps.push('no listing date');
  if (category !== null) complete += 1;
  else gaps.push('no category');
  if (chains.length > 0) complete += 1;
  else gaps.push('no chain');
  const completeness = complete / 4;

  const depth = Math.min(1, Math.max(0, (log10(tvlUsd) - log10(FLOOR_TVL_USD)) / (log10(DEEP_TVL_USD) - log10(FLOOR_TVL_USD))));

  let growthTrust = 0.5;
  if (change7d !== null) {
    growthTrust = change7d <= GROWTH_EDGE_LOW || change7d >= GROWTH_EDGE_HIGH ? 0 : 1;
    if (growthTrust === 0) gaps.push('growth at the clamp edge');
  }

  const score = Math.round((0.5 * completeness + 0.3 * depth + 0.2 * growthTrust) * 100) / 100;
  return { score, gaps };
}

/** One word for a score: what the dashboard prints beside the number. */
export function confidenceLabel(score: number): string {
  if (score >= 0.8) return 'strong';
  if (score >= 0.6) return 'fair';
  return 'thin';
}

/**
 * The caution step's action for a thin row: it names the missing figures, so the check is
 * specific instead of a generic warning.
 */
export function cautionText(gaps: string[]): string {
  const missing = gaps.length === 1 ? gaps[0]! : `${gaps.slice(0, -1).join(', ')} and ${gaps[gaps.length - 1]!}`;
  return `Before committing capital, check the protocol's own docs and points page: the snapshot records ${missing}, so this row's value rests on thinner evidence than the board's best rows.`;
}
