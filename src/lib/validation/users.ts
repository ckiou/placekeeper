import { z } from "zod";

import { newPasswordSchema } from "./auth";
import { optionalPhoneSchema } from "./nz";

/** Team user (admin login) schemas, shared by the forms and the Server Actions. */

const details = {
  fullName: z.string().trim().min(1, "Enter their name.").max(100, "Keep it under 100 characters."),
  phone: optionalPhoneSchema.transform((v) => (v === "" ? null : v)),
};

export const newUserSchema = z.object({
  ...details,
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
});
export type NewUserInput = z.input<typeof newUserSchema>;

/** The email isn't here: it's their login, so it can't be changed after they're added. */
export const userDetailsSchema = z.object(details);

export const ownPasswordSchema = z
  .object({ password: newPasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match." });
export type OwnPasswordInput = z.input<typeof ownPasswordSchema>;

export type UserStatus =
  | { kind: "off"; since: string }
  | { kind: "not-invited" }
  | { kind: "invited"; invitedAt: string }
  | { kind: "active" };

/** Access off, Not invited (the email didn't send), Invited (link not used yet) or Active. */
export function userStatus(user: {
  deactivatedAt: string | null;
  invitedAt: string | null;
  confirmedAt: string | null;
  lastSignInAt: string | null;
}): UserStatus {
  if (user.deactivatedAt) return { kind: "off", since: user.deactivatedAt };
  if (user.confirmedAt || user.lastSignInAt) return { kind: "active" };
  if (user.invitedAt) return { kind: "invited", invitedAt: user.invitedAt };
  return { kind: "not-invited" };
}
