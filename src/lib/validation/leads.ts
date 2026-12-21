import { z } from "zod";

/** Where a lead is up to. Matches the database enum `lead_status`. */
export const leadStatuses = ["new", "contacted", "appraisal_booked", "signed", "lost"] as const;
export type LeadStatus = (typeof leadStatuses)[number];

export const leadStatusLabels: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  appraisal_booked: "Appraisal booked",
  signed: "Signed",
  lost: "Lost",
};

/** The admin's update to a lead: its status and private notes. */
export const leadUpdateSchema = z.object({
  status: z.enum(leadStatuses, "Choose a status."),
  adminNotes: z.string().trim().max(2000, "Keep notes under 2000 characters."),
});

export type LeadUpdateInput = z.infer<typeof leadUpdateSchema>;
