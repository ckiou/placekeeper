import { daysBetween } from "@/lib/bookings/calendar";
import { formatNZD, formatStay } from "@/lib/format";
import type { StatementView, ViewLine } from "@/lib/statements/data";
import { gstNote } from "@/lib/statements/pdf-text";

/**
 * A statement's lines and totals, shared by the admin page and the owner portal. Mobile
 * first: each line is a description with its amount on the right and any GST underneath.
 */

function Line({ line, action }: { line: ViewLine; action?: React.ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0">
        <p>{line.description}</p>
        {line.gstCents !== 0 && <p className="text-sm text-muted-foreground">GST {formatNZD(line.gstCents)}</p>}
        {action}
      </div>
      <p className="shrink-0 font-medium tabular-nums">{formatNZD(line.amountCents)}</p>
    </li>
  );
}

function Total({ label, cents, strong }: { label: string; cents: number; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between gap-4 border-t-2 border-foreground pt-3 text-lg font-semibold" : "flex justify-between gap-4"}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatNZD(cents)}</dd>
    </div>
  );
}

export function StatementBody({
  statement: v,
  adjustmentAction,
}: {
  statement: StatementView;
  /** Admin only: a control under each adjustment (e.g. Remove). */
  adjustmentAction?: (line: ViewLine) => React.ReactNode;
}) {
  const t = v.totals;
  return (
    <div className="grid gap-6">
      {v.properties.length === 0 && <p className="text-muted-foreground">No stays checked out this month.</p>}
      {v.properties.map((p) => (
        <section key={p.propertyId} aria-labelledby={`p-${p.propertyId}`} className="rounded-(--radius-panel) border bg-card p-4 sm:p-6">
          <h2 id={`p-${p.propertyId}`} className="text-lg font-semibold">
            {p.propertyName}
          </h2>
          {p.stays.map((stay) => (
            <div key={`${stay.bookingId}-${stay.checkIn}`} className="mt-4">
              <h3 className="text-sm font-semibold">
                {formatStay(stay.checkIn, stay.checkOut)} · {daysBetween(stay.checkIn, stay.checkOut)} nights
              </h3>
              <ul className="divide-y">
                {stay.lines.map((l) => (
                  <Line key={l.id} line={l} />
                ))}
              </ul>
            </div>
          ))}
          {p.adjustments.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold">Adjustments</h3>
              <ul className="divide-y">
                {p.adjustments.map((l) => (
                  <Line key={l.id} line={l} action={adjustmentAction?.(l)} />
                ))}
              </ul>
            </div>
          )}
        </section>
      ))}

      <section aria-labelledby="totals" className="rounded-(--radius-panel) bg-secondary p-4 sm:p-6">
        <h2 id="totals" className="sr-only">
          Totals
        </h2>
        <dl className="grid gap-2">
          <Total label="Accommodation income" cents={t.grossCents} />
          {t.flatRateCreditCents !== 0 && <Total label="Flat-rate credit" cents={t.flatRateCreditCents} />}
          {t.channelFeesCents !== 0 && <Total label="Channel fees" cents={t.channelFeesCents} />}
          {t.cleaningCents !== 0 && <Total label="Cleaning" cents={t.cleaningCents} />}
          {t.managementFeeCents !== 0 && <Total label="Management fees" cents={t.managementFeeCents} />}
          {t.adjustmentsCents !== 0 && <Total label="Adjustments" cents={t.adjustmentsCents} />}
          <Total label="Net payable to you" cents={t.netPayoutCents} strong />
        </dl>
        <p className="mt-2 text-sm text-muted-foreground">Net GST in the lines above: {formatNZD(t.gstCents)}</p>
      </section>

      <p className="text-sm text-muted-foreground">
        {gstNote(v)}
        {v.footer && (
          <>
            <br />
            {v.footer}
          </>
        )}
      </p>
    </div>
  );
}

/** "4 stays", "1 stay". */
export function staysLabel(n: number) {
  return `${n} ${n === 1 ? "stay" : "stays"}`;
}
