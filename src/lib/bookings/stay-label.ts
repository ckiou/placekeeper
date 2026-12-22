import { formatSource } from "@/lib/format";

/**
 * The text inside a stay's calendar bar, sized to the days the bar covers: name and booking
 * site, then the name alone, then an initial. The bar's link always has the full details.
 */
export function stayBarLabel(guest: string | null, source: string, days: number): string {
  const name = guest || "Guest";
  if (days > 3) return `${name} · ${formatSource(source)}`;
  return days > 1 ? name : [...name][0].toUpperCase();
}
