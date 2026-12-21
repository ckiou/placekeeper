import { describe, expect, it } from "vitest";

import type { Database } from "@/lib/supabase/database.types";

import { type LeadStatus, leadStatuses, leadUpdateSchema } from "./leads";

describe("lead update schema", () => {
  it("accepts a status and notes, trimming the notes", () => {
    expect(leadUpdateSchema.parse({ status: "contacted", adminNotes: "  Called 21/12  " })).toEqual({
      status: "contacted",
      adminNotes: "Called 21/12",
    });
  });

  it("rejects an unknown status and very long notes", () => {
    expect(leadUpdateSchema.safeParse({ status: "won", adminNotes: "" }).success).toBe(false);
    expect(leadUpdateSchema.safeParse({ status: "new", adminNotes: "x".repeat(2001) }).success).toBe(false);
  });

  it("lists the same statuses as the database", () => {
    // Fails to compile if the database enum and this list drift apart.
    const fromDb: Database["public"]["Enums"]["lead_status"][] = [...leadStatuses];
    const toDb: LeadStatus[] = fromDb;
    expect(toDb).toHaveLength(5);
  });
});
