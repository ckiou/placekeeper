import { z } from "zod";

import { site } from "@/content/site";

/** Contact details shown in the footer and on the contact page (table `site_settings`). */
export const siteSettingsSchema = z.object({
  contactEmail: z.email("Enter a valid email address.").max(200),
  contactPhone: z
    .string()
    .trim()
    .min(6, "Enter a phone number.")
    .max(30, "Keep it under 30 characters.")
    .regex(/^\+?[0-9 ()-]+$/, "Use digits, spaces, brackets, + and - only."),
  officeHours: z.string().trim().min(1, "Enter your hours.").max(200, "Keep it under 200 characters."),
  tagline: z.string().trim().min(1, "Enter a tagline.").max(120, "Keep it under 120 characters."),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

export type SiteSettings = SiteSettingsInput & {
  /** tel: link for the phone number. */
  phoneHref: string;
  /** True until real contact details are saved in the CMS. */
  isPlaceholder: boolean;
};

/** Today's placeholder contact details from src/content/site.ts. */
export const defaultSiteSettings: SiteSettingsInput = {
  contactEmail: site.contact.email,
  contactPhone: site.contact.phone,
  officeHours: site.contact.hours,
  tagline: site.tagline,
};

/** "021 000 0000" -> "tel:+64210000000". Numbers already starting with + are kept. */
export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("0")) return `tel:+64${digits.slice(1)}`;
  return `tel:${digits}`;
}

export function toSiteSettings(input: SiteSettingsInput, isPlaceholder: boolean): SiteSettings {
  return { ...input, phoneHref: phoneHref(input.contactPhone), isPlaceholder };
}
