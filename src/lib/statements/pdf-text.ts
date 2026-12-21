import { bpsToPercent } from "@/lib/validation/properties";

import type { StatementView } from "./data";

/** The plain-English GST note printed on every statement. */
export function gstNote(v: Pick<StatementView, "ownerGstRegistered" | "flatRateCreditBps" | "businessGstRegistered">) {
  const income = v.ownerGstRegistered
    ? "As you're GST-registered, the GST on your accommodation income is passed to you for your GST return."
    : `As you're not GST-registered, you receive the flat-rate credit (${bpsToPercent(v.flatRateCreditBps)}% of the GST-exclusive accommodation income) instead of the GST, under the marketplace rules for short-stay accommodation.`;
  const fee = v.businessGstRegistered ? "GST is included in our management fee." : "PlaceKeeper isn't GST-registered, so no GST is charged on our management fee.";
  return `${income} ${fee} Amounts are in NZD.`;
}
