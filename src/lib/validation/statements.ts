import { z } from "zod";

import { optionalGst } from "./owners";
import { dollarsToCents, idSchema, percentToBps } from "./properties";

/** "2027-01". */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month.");

const rate = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => percentToBps(v) !== null, `Enter the ${label} as a percentage, e.g. 15.`)
    .transform((v) => percentToBps(v)!);

/** Statement settings on the organisation. ACCOUNTANT TO CONFIRM the rates (see src/lib/gst.ts). */
export const statementSettingsSchema = z
  .object({
    businessGstRegistered: z.boolean(),
    businessGstNumber: optionalGst,
    gstRate: rate("GST rate"),
    flatRateCredit: rate("flat-rate credit"),
    footer: z.string().trim().max(500, "Keep the footer to 500 characters."),
  })
  .refine((v) => !v.businessGstRegistered || v.businessGstNumber, {
    path: ["businessGstNumber"],
    message: "Enter PlaceKeeper's GST number, which statements must show once you're registered.",
  });
export type StatementSettingsInput = z.input<typeof statementSettingsSchema>;

const money = z
  .string()
  .trim()
  .refine((v) => {
    const c = dollarsToCents(v);
    return c !== null && c > 0 && c <= 10_000_000;
  }, "Enter an amount in dollars, e.g. 230 or 230.50.")
  .transform((v) => dollarsToCents(v)!);

const optionalMoney = z
  .string()
  .trim()
  .refine((v) => v === "" || dollarsToCents(v) !== null, "Enter the GST in dollars, or leave it blank to work it out.")
  .transform((v) => (v === "" ? null : dollarsToCents(v)!));

/** A manual line on a draft: a charge (deducted) or a credit (paid to the owner). */
export const adjustmentSchema = z
  .object({
    propertyId: idSchema,
    direction: z.enum(["charge", "credit"]),
    description: z.string().trim().min(2, "Describe the adjustment, e.g. Plumber, leaking tap.").max(200, "Keep it to 200 characters."),
    amount: money,
    gst: optionalMoney,
  })
  .refine((v) => v.gst === null || v.gst <= v.amount, { path: ["gst"], message: "GST can't be more than the amount." });
export type AdjustmentInput = z.input<typeof adjustmentSchema>;

export const voidSchema = z.object({
  reason: z.string().trim().min(3, "Say why, e.g. Wrong cleaning fee.").max(500, "Keep it to 500 characters."),
});
export type VoidInput = z.input<typeof voidSchema>;
