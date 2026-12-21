import { writeFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import type { StatementView } from "./data";
import { renderStatementPdf } from "./pdf";
import { gstNote } from "./pdf-text";

const line = (id: string, lineType: StatementView["properties"][number]["adjustments"][number]["lineType"], description: string, amountCents: number, gstCents = 0) => ({
  id,
  lineType,
  description,
  amountCents,
  gstCents,
  isManual: lineType === "adjustment",
});

export const sampleView: StatementView = {
  id: "s1",
  ownerId: "o1",
  ownerName: "Hana Walker",
  month: "2027-01",
  status: "issued",
  number: "PK-2027-01-0001",
  ownerGstRegistered: false,
  businessGstRegistered: false,
  businessGstNumber: null,
  gstRateBps: 1500,
  flatRateCreditBps: 850,
  footer: "Payouts are made by the 10th of the month.",
  totals: {
    grossCents: 100000,
    channelFeesCents: -17250,
    cleaningCents: -12000,
    managementFeeCents: -13422,
    gstCents: -3815,
    flatRateCreditCents: 8500,
    adjustmentsCents: -23000,
    netPayoutCents: 42828,
    stays: 1,
  },
  issuedAt: "2027-02-02T01:00:00Z",
  emailedAt: null,
  voidedAt: null,
  voidReason: null,
  pdfPath: null,
  updatedAt: "2027-02-02T01:00:00Z",
  properties: [
    {
      propertyId: "p1",
      propertyName: "Acacia Bay Lakefront, Taupō",
      stays: [
        {
          bookingId: "b1",
          checkIn: "2027-01-06",
          checkOut: "2027-01-10",
          lines: [
            line("l1", "booking_income", "Accommodation, Liam (Airbnb), excl. GST", 100000),
            line("l2", "flat_rate_credit", "Flat-rate credit (8.5%)", 8500),
            line("l3", "channel_fee", "Airbnb fee", -17250, -2250),
            line("l4", "cleaning", "Cleaning", -12000, -1565),
            line("l5", "management_fee", "Management fee (18%)", -13422),
          ],
        },
      ],
      adjustments: [line("l6", "adjustment", "Plumber, leaking tap", -23000, -3000)],
    },
  ],
};

describe("renderStatementPdf", () => {
  it("renders a PDF", async () => {
    const pdf = await renderStatementPdf(sampleView);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(5000);
    if (process.env.STATEMENT_PDF_OUT) writeFileSync(process.env.STATEMENT_PDF_OUT, pdf);
  }, 30_000);

  it("explains the GST treatment in plain words", () => {
    expect(gstNote(sampleView)).toContain("flat-rate credit (8.5%");
    expect(gstNote({ ...sampleView, ownerGstRegistered: true, businessGstRegistered: true })).toContain(
      "passed to you for your GST return",
    );
  });
});
