import "server-only";

import path from "node:path";

import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

import { daysBetween, formatMonth } from "@/lib/bookings/calendar";
import { formatDateNZ, formatNZD, formatTimestampDateNZ } from "@/lib/format";
import { bpsToPercent } from "@/lib/validation/properties";

import type { StatementView } from "./data";

/**
 * The statement PDF (A4). Made once when the statement is issued and stored, so the file
 * the owner downloads never changes. The font is Bricolage Grotesque (SIL Open Font
 * Licence, fonts/OFL.txt), read from disk so nothing is fetched while rendering and
 * macrons (Taupō) print correctly.
 */

const fonts = path.join(process.cwd(), "src/lib/statements/fonts");
Font.register({
  family: "Bricolage",
  fonts: [
    { src: path.join(fonts, "BricolageGrotesque-Regular.woff"), fontWeight: 400 },
    { src: path.join(fonts, "BricolageGrotesque-Bold.woff"), fontWeight: 700 },
  ],
});
// Long words are not hyphenated.
Font.registerHyphenationCallback((word) => [word]);

const ink = "#121212";
const muted = "#5A534B";
const sand = "#F1E8DA";

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingHorizontal: 40, paddingBottom: 90, fontFamily: "Bricolage", fontSize: 9.5, color: ink, lineHeight: 1.35 },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18 },
  brand: { fontSize: 18, fontWeight: 700, lineHeight: 1.2, marginBottom: 2 },
  muted: { color: muted },
  title: { fontSize: 14, fontWeight: 700, marginBottom: 2 },
  property: { fontSize: 11, fontWeight: 700, marginTop: 14, marginBottom: 4, paddingBottom: 3, borderBottom: `1.5pt solid ${ink}` },
  stay: { marginTop: 6, fontWeight: 700 },
  row: { flexDirection: "row", paddingVertical: 2 },
  desc: { flexGrow: 1, flexBasis: 0, paddingRight: 8 },
  num: { width: 80, textAlign: "right" },
  headRow: { flexDirection: "row", paddingVertical: 3, borderBottom: `0.75pt solid ${muted}`, color: muted, marginTop: 12 },
  totals: { marginTop: 18, padding: 10, backgroundColor: sand, borderRadius: 6 },
  net: { flexDirection: "row", marginTop: 6, paddingTop: 6, borderTop: `1.5pt solid ${ink}`, fontWeight: 700, fontSize: 12 },
  // Anchored from the top: with "bottom" React-PDF dropped the footer on this layout.
  footer: { position: "absolute", top: 762, left: 40, right: 40, fontSize: 7.5, color: muted, lineHeight: 1.3 },
  void: { marginBottom: 10, padding: 8, border: `1.5pt solid ${ink}`, fontWeight: 700 },
});

function Row({ label, amount, gst, bold }: { label: string; amount: number; gst?: number; bold?: boolean }) {
  return (
    <View style={[s.row, bold ? { fontWeight: 700 } : {}]} wrap={false}>
      <Text style={s.desc}>{label}</Text>
      <Text style={s.num}>{gst ? formatNZD(gst) : ""}</Text>
      <Text style={s.num}>{formatNZD(amount)}</Text>
    </View>
  );
}

/** The plain-English GST note printed on every statement. */
export function gstNote(v: Pick<StatementView, "ownerGstRegistered" | "flatRateCreditBps" | "businessGstRegistered">) {
  const income = v.ownerGstRegistered
    ? "As you're GST-registered, the GST on your accommodation income is passed to you for your GST return."
    : `As you're not GST-registered, you receive the flat-rate credit (${bpsToPercent(v.flatRateCreditBps)}% of the GST-exclusive accommodation income) instead of the GST, under the marketplace rules for short-stay accommodation.`;
  const fee = v.businessGstRegistered ? "GST is included in our management fee." : "PlaceKeeper isn't GST-registered, so no GST is charged on our management fee.";
  return `${income} ${fee} Amounts are in NZD.`;
}


function StatementDocument({ v }: { v: StatementView }) {
  const t = v.totals;
  return (
    <Document title={`PlaceKeeper statement ${v.number ?? ""} ${formatMonth(v.month)}`} author="PlaceKeeper" language="en-NZ">
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.brand}>PlaceKeeper</Text>
            <Text style={s.muted}>Holiday home management, Taupō and Auckland</Text>
            {v.businessGstRegistered && v.businessGstNumber && <Text style={s.muted}>GST number {v.businessGstNumber}</Text>}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.title}>Owner statement</Text>
            <Text>{formatMonth(v.month)}</Text>
            {v.number && <Text style={s.muted}>{v.number}</Text>}
            {v.issuedAt && <Text style={s.muted}>Issued {formatTimestampDateNZ(v.issuedAt)}</Text>}
          </View>
        </View>

        <Text style={{ fontWeight: 700 }}>{v.ownerName}</Text>
        <Text style={s.muted}>Stays that checked out in {formatMonth(v.month)}.</Text>
        {v.status === "void" && <Text style={s.void}>VOID: replaced by a corrected statement. {v.voidReason ?? ""}</Text>}

        <View style={s.headRow}>
          <Text style={s.desc}>Description</Text>
          <Text style={s.num}>GST</Text>
          <Text style={s.num}>Amount</Text>
        </View>

        {v.properties.map((p) => (
          <View key={p.propertyId}>
            <Text style={s.property}>{p.propertyName}</Text>
            {p.stays.map((stay) => (
              <View key={`${stay.bookingId}-${stay.checkIn}`} wrap={false}>
                <Text style={s.stay}>
                  {formatDateNZ(stay.checkIn)} to {formatDateNZ(stay.checkOut)}, {daysBetween(stay.checkIn, stay.checkOut)} nights
                </Text>
                {stay.lines.map((l) => (
                  <Row key={l.id} label={l.description} amount={l.amountCents} gst={l.gstCents} />
                ))}
              </View>
            ))}
            {p.adjustments.length > 0 && <Text style={s.stay}>Adjustments</Text>}
            {p.adjustments.map((l) => (
              <Row key={l.id} label={l.description} amount={l.amountCents} gst={l.gstCents} />
            ))}
          </View>
        ))}
        {v.properties.length === 0 && <Text style={{ marginTop: 10 }}>No stays this month.</Text>}

        <View style={s.totals} wrap={false}>
          <Row label="Accommodation income" amount={t.grossCents} />
          {t.flatRateCreditCents !== 0 && <Row label="Flat-rate credit" amount={t.flatRateCreditCents} />}
          {t.channelFeesCents !== 0 && <Row label="Channel fees" amount={t.channelFeesCents} />}
          {t.cleaningCents !== 0 && <Row label="Cleaning" amount={t.cleaningCents} />}
          {t.managementFeeCents !== 0 && <Row label="Management fees" amount={t.managementFeeCents} />}
          {t.adjustmentsCents !== 0 && <Row label="Adjustments" amount={t.adjustmentsCents} />}
          <View style={s.net}>
            <Text style={s.desc}>Net payable to you</Text>
            <Text style={s.num}>{formatNZD(t.netPayoutCents)}</Text>
          </View>
          <Text style={[s.muted, { marginTop: 4 }]}>Net GST in the lines above: {formatNZD(t.gstCents)}</Text>
        </View>


        <View style={s.footer} fixed>
          <Text>{gstNote(v)}</Text>
          {v.footer ? <Text>{v.footer}</Text> : null}
          <Text render={({ pageNumber, totalPages }) => `${v.number ?? "Draft"} · page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderStatementPdf(v: StatementView): Promise<Buffer> {
  return renderToBuffer(<StatementDocument v={v} />);
}
