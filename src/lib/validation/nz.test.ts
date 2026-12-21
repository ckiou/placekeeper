import { describe, expect, it } from "vitest";

import { bankAccountSchema, formatIrdNumber, irdNumberSchema, isValidIrdNumber, normaliseBankAccount, optionalPhoneSchema } from "./nz";

describe("NZ bank accounts", () => {
  it("normalises common ways of writing an account", () => {
    expect(normaliseBankAccount("12-3456-7890123-001")).toBe("12-3456-7890123-001");
    expect(normaliseBankAccount("12-3456-7890123-01")).toBe("12-3456-7890123-001");
    expect(normaliseBankAccount(" 12 3456 7890123 01 ")).toBe("12-3456-7890123-001");
    expect(normaliseBankAccount("123456789012301")).toBe("12-3456-7890123-001");
    expect(normaliseBankAccount("1234567890123001")).toBe("12-3456-7890123-001");
  });

  it("rejects anything else", () => {
    for (const bad of ["", "12-3456-789012-001", "AB-3456-7890123-001", "12345", "12-3456-7890123-0001"]) {
      expect(normaliseBankAccount(bad)).toBeNull();
    }
    expect(bankAccountSchema.safeParse("nope").success).toBe(false);
    expect(bankAccountSchema.parse("12 3456 7890123 01")).toBe("12-3456-7890123-001");
  });
});

describe("IRD numbers", () => {
  // Inland Revenue's published test examples.
  it("accepts valid numbers", () => {
    for (const ird of ["49091850", "35901981", "49098576", "136410132", "049-091-850"]) {
      expect(isValidIrdNumber(ird)).toBe(true);
    }
  });

  it("rejects wrong check digits and out-of-range numbers", () => {
    for (const ird of ["136410133", "9125568", "49091851", "150000001", "abc", ""]) {
      expect(isValidIrdNumber(ird)).toBe(false);
    }
  });

  it("formats as three groups of three", () => {
    expect(formatIrdNumber("49091850")).toBe("049-091-850");
    expect(irdNumberSchema.parse("136 410 132")).toBe("136-410-132");
  });
});

describe("phone numbers", () => {
  it("accepts NZ numbers or blank", () => {
    expect(optionalPhoneSchema.safeParse("021 000 0001").success).toBe(true);
    expect(optionalPhoneSchema.safeParse("+64 21 000 0001").success).toBe(true);
    expect(optionalPhoneSchema.safeParse("").success).toBe(true);
    expect(optionalPhoneSchema.safeParse("call me").success).toBe(false);
  });
});
