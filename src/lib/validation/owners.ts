import { z } from "zod";

import { bankAccountSchema, irdNumberSchema, isValidIrdNumber, formatIrdNumber, optionalPhoneSchema } from "./nz";

/** Owner schemas, shared by the forms and the Server Actions (admin and owner portal). */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => (v === "" ? null : v));

export const ownerDetailsSchema = z.object({
  displayName: z.string().trim().min(1, "Enter the name to show, e.g. Tom and Priya Lee.").max(100, "Keep it under 100 characters."),
  legalName: optionalText(150),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  phone: optionalPhoneSchema.transform((v) => (v === "" ? null : v)),
  gstRegistered: z.boolean(),
});
export type OwnerDetailsInput = z.input<typeof ownerDetailsSchema>;

/** "" or a valid value. */
const optional = <T extends z.ZodType<string, string>>(schema: T) =>
  z.union([z.literal("").transform(() => null), schema]);

/** A GST number has the same form and check digit as an IRD number. */
const gstNumberSchema = z
  .string()
  .trim()
  .refine(isValidIrdNumber, "That isn't a valid GST number. Check the 8 or 9 digits.")
  .transform(formatIrdNumber);

/** The admin's payout form: shows and saves every value. "" clears a value. */
export const ownerPayoutSchema = z.object({
  bankAccount: optional(bankAccountSchema),
  irdNumber: optional(irdNumberSchema),
  gstNumber: optional(gstNumberSchema),
});
export type OwnerPayoutInput = z.input<typeof ownerPayoutSchema>;

/**
 * The owner's own payout form. They never see the saved values, so "" means "leave it as
 * it is", and they must enter at least one.
 */
export const ownerSelfPayoutSchema = z
  .object({
    bankAccount: optional(bankAccountSchema),
    irdNumber: optional(irdNumberSchema),
  })
  .refine((v) => v.bankAccount !== null || v.irdNumber !== null, {
    path: ["bankAccount"],
    message: "Enter a bank account or IRD number to save.",
  });
export type OwnerSelfPayoutInput = z.input<typeof ownerSelfPayoutSchema>;

/** The owner's own contact details (their login's profile). */
export const ownerSelfDetailsSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(100, "Keep it under 100 characters."),
  phone: optionalPhoneSchema.transform((v) => (v === "" ? null : v)),
});
export type OwnerSelfDetailsInput = z.input<typeof ownerSelfDetailsSchema>;

export type PortalStatus = { kind: "not-invited" } | { kind: "invited"; invitedAt: string | null } | { kind: "active" };

/** Not invited, Invited (not used the link yet) or Active (has logged in). */
export function portalStatus(owner: {
  hasLogin: boolean;
  invitedAt: string | null;
  confirmedAt: string | null;
  lastSignInAt: string | null;
}): PortalStatus {
  if (owner.hasLogin && (owner.confirmedAt || owner.lastSignInAt)) return { kind: "active" };
  if (owner.hasLogin || owner.invitedAt) return { kind: "invited", invitedAt: owner.invitedAt };
  return { kind: "not-invited" };
}
