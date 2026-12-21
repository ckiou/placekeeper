import { covers, formatLongDate, formatMonth, monthWeeks } from "@/lib/bookings/calendar";
import type { OwnerBlock, OwnerStay } from "@/lib/bookings/owner-data";
import { formatSource } from "@/lib/format";
import { blockReasonLabels } from "@/lib/validation/bookings";

const weekdays = [
  ["Mon", "Monday"],
  ["Tue", "Tuesday"],
  ["Wed", "Wednesday"],
  ["Thu", "Thursday"],
  ["Fri", "Friday"],
  ["Sat", "Saturday"],
  ["Sun", "Sunday"],
] as const;

export const blockedLabel = (reason: string) =>
  reason === "channel_unavailable"
    ? "Closed on a booking site"
    : (blockReasonLabels[reason as keyof typeof blockReasonLabels] ?? "Blocked");

export const hatched = {
  backgroundImage:
    "repeating-linear-gradient(135deg, var(--secondary) 0 6px, color-mix(in srgb, var(--input) 35%, var(--secondary)) 6px 8px)",
};

/**
 * A month as a table, Monday first. Each day shows its night: booked (coral), blocked
 * (hatched sand) or free. Every cell has a full text description for screen readers.
 */
export function MonthCalendar({
  month,
  stays,
  blocks,
  today,
}: {
  month: string;
  stays: OwnerStay[];
  blocks: OwnerBlock[];
  today: string;
}) {
  return (
    <table className="w-full table-fixed border-separate border-spacing-1 text-center">
      <caption className="sr-only">
        {formatMonth(month)}. Each day shows whether that night is booked, blocked or free.
      </caption>
      <thead>
        <tr>
          {weekdays.map(([short, long]) => (
            <th key={short} scope="col" className="pb-1 text-xs font-semibold text-muted-foreground">
              <abbr title={long} className="no-underline">
                {short}
              </abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthWeeks(month).map((week, i) => (
          <tr key={i}>
            {week.map((date, j) => {
              if (!date) return <td key={j} />;
              const stay = stays.find((s) => covers({ start: s.checkIn, end: s.checkOut }, date));
              const block = stay ? undefined : blocks.find((b) => covers({ start: b.startsOn, end: b.endsOn }, date));
              const arrival = stays.find((s) => s.checkIn === date);
              const status = stay
                ? `booked${stay.guest ? `, ${stay.guest}` : ""}, ${formatSource(stay.source)}${arrival ? ", arrival day" : ""}`
                : block
                  ? `blocked, ${blockedLabel(block.reason)}`
                  : "free";
              const isToday = date === today;
              return (
                <td
                  key={date}
                  className={`h-12 rounded-xl align-top text-sm tabular-nums sm:h-16 ${stay ? "border-2 border-foreground bg-primary font-semibold" : block ? "border-2 border-foreground" : "bg-card"} ${isToday ? "outline-2 outline-offset-1 outline-brand" : ""}`}
                  style={block ? hatched : undefined}
                >
                  <span className="sr-only">{`${formatLongDate(date)}${isToday ? ", today" : ""}: ${status}`}</span>
                  <span aria-hidden="true" className="block pt-1.5">
                    {Number(date.slice(8))}
                  </span>
                  {arrival && (
                    <span aria-hidden="true" className="hidden truncate px-1 text-[0.7rem] font-semibold sm:block">
                      {arrival.guest ?? "Guest"}
                    </span>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
