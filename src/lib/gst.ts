/**
 * GST for PlaceKeeper. ALL GST maths lives here, so it can be checked and changed in one place.
 *
 * ACCOUNTANT TO CONFIRM: PlaceKeeper treats itself as a "listing intermediary" under the
 * NZ marketplace GST rules for short-stay accommodation (in force from 1 April 2024):
 *  - GST is charged at the standard rate on accommodation booked through us;
 *  - for owners who are NOT GST-registered, a flat-rate credit (8.5% of the
 *    GST-exclusive price) is passed on to them in place of input tax.
 * This treatment, and how fees such as cleaning are handled, must be confirmed by an
 * accountant before the first real statement. The rates are settings, not magic numbers.
 *
 * Money is integer cents (NZD). Rates are basis points (1500 = 15%). Rounding is to the
 * nearest cent, halves up (amounts are never negative here).
 */

export type GstRates = {
  /** Standard GST rate in basis points. */
  gstRateBps: number;
  /** Flat-rate credit for non-registered owners, in basis points of the GST-exclusive amount. */
  flatRateCreditBps: number;
};

export const DEFAULT_GST_RATES: GstRates = { gstRateBps: 1500, flatRateCreditBps: 850 };

function assertCents(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("Money must be non-negative integer cents");
}

function assertRate(bps: number) {
  if (!Number.isInteger(bps) || bps < 0 || bps > 10000) throw new Error("A rate must be 0–10000 basis points");
}

/** The GST inside a GST-inclusive amount: 12000 → 1565 at 15%. */
export function gstFromInclusive(inclusiveCents: number, rates: GstRates = DEFAULT_GST_RATES): number {
  assertCents(inclusiveCents);
  assertRate(rates.gstRateBps);
  return Math.round((inclusiveCents * rates.gstRateBps) / (10000 + rates.gstRateBps));
}

/** The GST-exclusive part of a GST-inclusive amount: 12000 → 10435 at 15%. */
export function exclusiveFromInclusive(inclusiveCents: number, rates: GstRates = DEFAULT_GST_RATES): number {
  return inclusiveCents - gstFromInclusive(inclusiveCents, rates);
}

/** GST to add to a GST-exclusive amount: 10000 → 1500 at 15%. */
export function gstOnExclusive(exclusiveCents: number, rates: GstRates = DEFAULT_GST_RATES): number {
  assertCents(exclusiveCents);
  assertRate(rates.gstRateBps);
  return Math.round((exclusiveCents * rates.gstRateBps) / 10000);
}

/** The flat-rate credit on a GST-exclusive amount: 10000 → 850 at 8.5%. Milestone 5 uses this. */
export function flatRateCredit(exclusiveCents: number, rates: GstRates = DEFAULT_GST_RATES): number {
  assertCents(exclusiveCents);
  assertRate(rates.flatRateCreditBps);
  return Math.round((exclusiveCents * rates.flatRateCreditBps) / 10000);
}

/** An inclusive amount split for storage: total and GST, both in cents. */
export function splitInclusive(inclusiveCents: number, rates: GstRates = DEFAULT_GST_RATES) {
  return { totalCents: inclusiveCents, gstCents: gstFromInclusive(inclusiveCents, rates) };
}
