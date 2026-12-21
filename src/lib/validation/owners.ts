import { z } from "zod";

import { formatIrdNumber, isValidIrdNumber, normaliseBankAccount, optionalPhoneSchema } from "./nz";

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

/** "" (→ null) or a valid value, with the field's own error message. */
const optionalBank = z
  .string()
  .trim()
  .refine((v) => v === "" || normaliseBankAccount(v) !== null, "Enter a NZ bank account as 12-3456-7890123-001.")
  .transform((v) => (v === "" ? null : normaliseBankAccount(v)!));

const optionalIrd = z
  .string()
  .trim()
  .refine((v) => v === "" || isValidIrdNumber(v), "That isn't a valid IRD number. Check the 8 or 9 digits.")
  .transform((v) => (v === "" ? null : formatIrdNumber(v)));

/** A GST number has the same form and check digit as an IRD number. */
export const optionalGst = z
  .string()
  .trim()
  .refine((v) => v === "" || isValidIrdNumber(v), "That isn't a valid GST number. Check the 8 or 9 digits.")
  .transform((v) => (v === "" ? null : formatIrdNumber(v)));

/** The admin's payout form: shows and saves every value. "" clears a value. */
export const ownerPayoutSchema = z.object({
  bankAccount: optionalBank,
  irdNumber: optionalIrd,
  gstNumber: optionalGst,
});
export type OwnerPayoutInput = z.input<typeof ownerPayoutSchema>;

/**
 * The owner's own payout form. They never see the saved values, so "" means "leave it as
 * it is", and they must enter at least one.
 */
export const ownerSelfPayoutSchema = z
  .object({
    bankAccount: optionalBank,
    irdNumber: optionalIrd,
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
