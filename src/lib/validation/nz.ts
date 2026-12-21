import { z } from "zod";

/**
 * NZ number checks shared by the forms and the server actions.
 * They check the format (and the IRD check digit); they can't tell whether an account
 * exists, so the admin still confirms details before the first payout.
 */

/** "12-3456-7890123-001" (or with spaces, or 2-digit suffix) → "12-3456-7890123-001". Null if not a NZ bank account. */
export function normaliseBankAccount(input: string): string | null {
  const trimmed = input.trim();
  let parts: string[] | null = null;
  const grouped = /^(\d{2})[\s-]+(\d{4})[\s-]+(\d{7})[\s-]+(\d{2,3})$/.exec(trimmed);
  if (grouped) parts = grouped.slice(1);
  else if (/^\d{15,16}$/.test(trimmed)) {
    parts = [trimmed.slice(0, 2), trimmed.slice(2, 6), trimmed.slice(6, 13), trimmed.slice(13)];
  }
  if (!parts) return null;
  const [bank, branch, account, suffix] = parts;
  return `${bank}-${branch}-${account}-${suffix.padStart(3, "0")}`;
}

const IRD_WEIGHTS = [3, 2, 7, 6, 5, 4, 3, 2];
const IRD_SECONDARY_WEIGHTS = [7, 4, 3, 2, 5, 2, 7, 6];

/** Inland Revenue's published check-digit algorithm for IRD numbers. */
export function isValidIrdNumber(input: string): boolean {
  const digits = input.replace(/[\s-]/g, "");
  if (!/^\d{8,9}$/.test(digits)) return false;
  const value = Number(digits);
  if (value < 10_000_000 || value > 150_000_000) return false;

  const padded = digits.padStart(9, "0");
  const base = padded.slice(0, 8).split("").map(Number);
  const check = Number(padded[8]);

  const checkDigit = (weights: number[]) => {
    const remainder = base.reduce((sum, d, i) => sum + d * weights[i], 0) % 11;
    return remainder === 0 ? 0 : 11 - remainder;
  };
  let expected = checkDigit(IRD_WEIGHTS);
  if (expected === 10) expected = checkDigit(IRD_SECONDARY_WEIGHTS);
  if (expected === 10) return false;
  return expected === check;
}

/** "49091850" → "049-091-850". */
export function formatIrdNumber(input: string): string {
  const padded = input.replace(/[\s-]/g, "").padStart(9, "0");
  return `${padded.slice(0, 3)}-${padded.slice(3, 6)}-${padded.slice(6)}`;
}

export const bankAccountSchema = z
  .string()
  .trim()
  .refine((v) => normaliseBankAccount(v) !== null, "Enter a NZ bank account as 12-3456-7890123-001.")
  .transform((v) => normaliseBankAccount(v)!);

export const irdNumberSchema = z
  .string()
  .trim()
  .refine(isValidIrdNumber, "That isn't a valid IRD number. Check the 8 or 9 digits.")
  .transform(formatIrdNumber);

/** Optional NZ phone number: digits, spaces, brackets, hyphens and a leading +. "" means none. */
export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(40, "Keep it under 40 characters.")
  .refine((v) => v === "" || /^\+?[\d\s()-]{7,}$/.test(v), "Enter a valid phone number, or leave it blank.");
