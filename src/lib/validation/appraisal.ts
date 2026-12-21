import { z } from "zod";

import { appraisalUses, regions } from "@/content/site";

/**
 * "Get a rental appraisal" form schema.
 * Shared by the browser form and the server action that saves the lead and
 * emails the admin (src/lib/leads/actions.ts).
 */
export const bedroomOptions = ["1", "2", "3", "4", "5", "6+"] as const;

const regionList: string[] = [...regions.map((r) => r.name), "Somewhere else"];
const regionNames = regionList as [string, ...string[]];
const useValues = appraisalUses.map((u) => u.value) as [string, ...string[]];

export const appraisalRegionOptions = regionNames;

export const appraisalSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\+?[\d\s()-]{7,}$/.test(v), "Please enter a valid phone number, or leave it blank."),
  address: z.string().trim().min(5, "Please enter the property address."),
  region: z.enum(regionNames, "Please choose a region."),
  bedrooms: z.enum(bedroomOptions, "Please choose the number of bedrooms."),
  currentUse: z.enum(useValues, "Please tell us how the property is used now."),
  message: z.string().trim().max(1000, "Please keep your message under 1000 characters."),
  /** Honeypot: hidden from people, so only bots fill it in. See src/lib/leads/intake.ts. */
  website: z.string().max(500).optional(),
});

export type AppraisalInput = z.infer<typeof appraisalSchema>;
