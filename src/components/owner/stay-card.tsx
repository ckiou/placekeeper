import { formatShortDateNZ, formatSource } from "@/lib/format";
import type { OwnerStay } from "@/lib/bookings/owner-data";

/** A stay as the owner sees it: dates, nights, guest and channel. No amounts. */
export function StayCard({ stay, showProperty = false }: { stay: OwnerStay; showProperty?: boolean }) {
  return (
    <li className="rounded-(--radius-panel) bg-card p-4">
      <p className="font-semibold">
        {formatShortDateNZ(stay.checkIn)} → {formatShortDateNZ(stay.checkOut)}
        <span className="font-normal text-muted-foreground">
          {" "}
          · {stay.nights} {stay.nights === 1 ? "night" : "nights"}
        </span>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {showProperty && `${stay.propertyName} · `}
        {stay.guest ?? "Guest"}
        {stay.guests ? ` (${stay.guests} ${stay.guests === 1 ? "guest" : "guests"})` : ""} · {formatSource(stay.source)}
      </p>
      {stay.note && <p className="mt-2 text-sm">{stay.note}</p>}
    </li>
  );
}
