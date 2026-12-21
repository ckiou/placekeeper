import { exclusiveFromInclusive, flatRateCredit, gstOnExclusive, type GstRates } from "@/lib/gst";

/**
 * Works out a monthly owner statement from plain inputs (no database), so every figure is
 * tested and a statement can be re-run from stored data. All GST and credit figures come
 * from src/lib/gst.ts.
 *
 * ACCOUNTANT TO CONFIRM (decided with the business 21/12/2026, treatment not yet signed off):
 *  - A stay belongs to the month its guest checks out (Pacific/Auckland dates).
 *  - Accommodation income is shown excluding GST. GST-registered owners also receive the GST
 *    on the stay for their own GST return; owners who aren't registered receive the
 *    flat-rate credit (8.5% of the GST-exclusive guest total, which includes the cleaning
 *    fee the guest paid) in its place.
 *  - The channel fee and cleaning fee are deducted including GST, with the GST shown.
 *  - The management fee is a % of the rent after fees: guest total − channel fee −
 *    cleaning fee, all excluding GST. GST is added to it only when PlaceKeeper is
 *    GST-registered.
 *  - A co-owner's lines are the whole booking's lines times their share, rounded per line.
 *
 * Money is signed integer cents: money to the owner is positive, deductions negative. Each
 * line's GST carries the same sign as its amount.
 */

export type StatementLineType =
  | "booking_income"
  | "channel_fee"
  | "cleaning"
  | "management_fee"
  | "flat_rate_credit"
  | "adjustment";

export type BookingAmounts = {
  grossCents: number;
  grossGstCents: number;
  channelFeeCents: number;
  channelFeeGstCents: number;
  cleaningFeeCents: number;
  cleaningFeeGstCents: number;
};

export type StatementBooking = {
  bookingId: string;
  propertyId: string;
  propertyName: string;
  checkIn: string;
  checkOut: string;
  guest: string | null;
  /** Channel label, e.g. "Airbnb". */
  channel: string;
  /** Null until the admin enters the booking's amounts. */
  amounts: BookingAmounts | null;
  /** The owner's share of the property, in basis points (10000 = 100%). */
  shareBps: number;
  /** The property's management fee, in basis points. Null when not set yet. */
  managementFeeBps: number | null;
};

export type StatementAdjustment = {
  propertyId: string;
  propertyName: string;
  description: string;
  /** Signed, including GST. */
  amountCents: number;
  /** Signed like the amount. */
  gstCents: number;
};

export type StatementSettings = GstRates & { businessGstRegistered: boolean };

export type StatementLine = {
  propertyId: string;
  propertyName: string;
  bookingId: string | null;
  stayCheckIn: string | null;
  stayCheckOut: string | null;
  lineType: StatementLineType;
  description: string;
  amountCents: number;
  gstCents: number;
  isManual: boolean;
  sortOrder: number;
};

export type StatementTotals = {
  grossCents: number;
  channelFeesCents: number;
  cleaningCents: number;
  managementFeeCents: number;
  gstCents: number;
  flatRateCreditCents: number;
  adjustmentsCents: number;
  netPayoutCents: number;
  stays: number;
};

export type BuiltStatement = {
  lines: StatementLine[];
  totals: StatementTotals;
  /** Bookings left out because their amounts aren't entered yet. */
  missingAmounts: StatementBooking[];
  /** Properties with stays but no management fee set. */
  missingFee: string[];
};

/** `bps` of an amount, rounded to the cent, halves away from zero. */
export function percentOf(cents: number, bps: number): number {
  if (!Number.isSafeInteger(cents) || !Number.isInteger(bps) || bps < 0 || bps > 10000) {
    throw new Error("percentOf needs integer cents and 0–10000 basis points");
  }
  const result = Math.sign(cents) * Math.round((Math.abs(cents) * bps) / 10000);
  return result === 0 ? 0 : result; // never -0
}

const formatBps = (bps: number) => `${(bps / 100).toFixed(2).replace(/\.?0+$/, "")}%`;

/** The lines of one whole booking (before the owner's share). */
function bookingLines(
  b: StatementBooking & { amounts: BookingAmounts },
  ownerGstRegistered: boolean,
  settings: StatementSettings,
): Omit<StatementLine, "sortOrder">[] {
  const a = b.amounts;
  const base = {
    propertyId: b.propertyId,
    propertyName: b.propertyName,
    bookingId: b.bookingId,
    stayCheckIn: b.checkIn,
    stayCheckOut: b.checkOut,
    isManual: false,
  };
  const incomeExclusive = a.grossCents - a.grossGstCents;
  const lines: Omit<StatementLine, "sortOrder">[] = [
    {
      ...base,
      lineType: "booking_income",
      description: `Accommodation${b.guest ? `, ${b.guest}` : ""} (${b.channel}), excl. GST`,
      amountCents: incomeExclusive,
      gstCents: 0,
    },
  ];
  if (ownerGstRegistered) {
    lines.push({
      ...base,
      lineType: "booking_income",
      description: "GST on accommodation (for your GST return)",
      amountCents: a.grossGstCents,
      gstCents: a.grossGstCents,
    });
  } else {
    lines.push({
      ...base,
      lineType: "flat_rate_credit",
      description: `Flat-rate credit (${formatBps(settings.flatRateCreditBps)})`,
      amountCents: flatRateCredit(incomeExclusive, settings),
      gstCents: 0,
    });
  }
  if (a.channelFeeCents > 0) {
    lines.push({
      ...base,
      lineType: "channel_fee",
      description: `${b.channel} fee`,
      amountCents: -a.channelFeeCents,
      gstCents: a.channelFeeGstCents === 0 ? 0 : -a.channelFeeGstCents,
    });
  }
  if (a.cleaningFeeCents > 0) {
    lines.push({
      ...base,
      lineType: "cleaning",
      description: "Cleaning",
      amountCents: -a.cleaningFeeCents,
      gstCents: a.cleaningFeeGstCents === 0 ? 0 : -a.cleaningFeeGstCents,
    });
  }
  if (b.managementFeeBps) {
    const rentAfterFees = Math.max(
      0,
      incomeExclusive - (a.channelFeeCents - a.channelFeeGstCents) - (a.cleaningFeeCents - a.cleaningFeeGstCents),
    );
    const fee = percentOf(rentAfterFees, b.managementFeeBps);
    const gst = settings.businessGstRegistered ? gstOnExclusive(fee, settings) : 0;
    if (fee > 0) {
      lines.push({
        ...base,
        lineType: "management_fee",
        description: `Management fee (${formatBps(b.managementFeeBps)}${gst ? " + GST" : ""})`,
        amountCents: -(fee + gst),
        gstCents: gst === 0 ? 0 : -gst,
      });
    }
  }
  return lines;
}

/** Sums the lines into the statement's totals. */
export function totalsOf(lines: Pick<StatementLine, "lineType" | "amountCents" | "gstCents" | "bookingId">[]): StatementTotals {
  const sum = (type: StatementLineType) =>
    lines.filter((l) => l.lineType === type).reduce((t, l) => t + l.amountCents, 0);
  return {
    grossCents: sum("booking_income"),
    channelFeesCents: sum("channel_fee"),
    cleaningCents: sum("cleaning"),
    managementFeeCents: sum("management_fee"),
    flatRateCreditCents: sum("flat_rate_credit"),
    adjustmentsCents: sum("adjustment"),
    gstCents: lines.reduce((t, l) => t + l.gstCents, 0),
    netPayoutCents: lines.reduce((t, l) => t + l.amountCents, 0),
    stays: new Set(lines.filter((l) => l.bookingId).map((l) => l.bookingId)).size,
  };
}

/**
 * Builds one owner's statement for a month from the stays that check out in it (the caller
 * chooses them) and any manual adjustments.
 */
export function buildStatement(input: {
  bookings: StatementBooking[];
  adjustments: StatementAdjustment[];
  ownerGstRegistered: boolean;
  settings: StatementSettings;
}): BuiltStatement {
  const missingAmounts = input.bookings.filter((b) => b.amounts === null);
  const priced = input.bookings
    .filter((b): b is StatementBooking & { amounts: BookingAmounts } => b.amounts !== null)
    .sort((x, y) => x.propertyName.localeCompare(y.propertyName) || x.checkOut.localeCompare(y.checkOut) || x.checkIn.localeCompare(y.checkIn));

  const lines: Omit<StatementLine, "sortOrder">[] = [];
  for (const b of priced) {
    for (const line of bookingLines(b, input.ownerGstRegistered, input.settings)) {
      lines.push({
        ...line,
        amountCents: percentOf(line.amountCents, b.shareBps),
        gstCents: percentOf(line.gstCents, b.shareBps),
      });
    }
  }
  for (const adj of input.adjustments) {
    lines.push({
      propertyId: adj.propertyId,
      propertyName: adj.propertyName,
      bookingId: null,
      stayCheckIn: null,
      stayCheckOut: null,
      lineType: "adjustment",
      description: adj.description,
      amountCents: adj.amountCents,
      gstCents: adj.gstCents,
      isManual: true,
    });
  }

  const numbered = lines.map((l, i) => ({ ...l, sortOrder: i }));
  const missingFee = [...new Set(priced.filter((b) => !b.managementFeeBps).map((b) => b.propertyName))];
  return { lines: numbered, totals: totalsOf(numbered), missingAmounts, missingFee };
}

/** The adjustment's GST when the admin leaves it blank: worked out from the signed amount. */
export function adjustmentGst(amountCents: number, rates: GstRates): number {
  const gst = Math.abs(amountCents) - exclusiveFromInclusive(Math.abs(amountCents), rates);
  return amountCents < 0 && gst > 0 ? -gst : gst;
}

/** "2027-01" and 3 → "PK-2027-01-0003". */
export function statementNumber(month: string, sequence: number): string {
  if (!/^\d{4}-\d{2}$/.test(month) || !Number.isInteger(sequence) || sequence < 1 || sequence > 9999) {
    throw new Error("Bad statement number parts");
  }
  return `PK-${month}-${String(sequence).padStart(4, "0")}`;
}

/** The month before the one `today` (YYYY-MM-DD) is in: statements are for last month. */
export function previousMonth(today: string): string {
  const [y, m] = today.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
