import { z } from "zod";

/** Shared by the login forms (React Hook Form) and the login Server Actions. */

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Please enter a valid email address."));

export const magicLinkSchema = z.object({ email });
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;

export const passwordLoginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password.").max(200),
});
export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;

/** Rules for a new admin password (used by scripts/create-admin.ts). */
export const newPasswordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(200)
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Use letters and at least one number.");

export type FormResult = { ok: true; message?: string } | { ok: false; message: string };
