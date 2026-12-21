import { z } from "zod";

/**
 * Property schemas, shared by the admin editor (React Hook Form) and the Server Actions
 * in src/lib/properties/admin-actions.ts. Forms hold text as typed ("18", "120.00");
 * the schemas turn it into what the database stores (basis points, integer cents).
 */

export const propertyRegions = ["Taupō", "Auckland"] as const;
export type PropertyRegion = (typeof propertyRegions)[number];

export const MAX_PHOTOS = 30;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_HIGHLIGHTS = 8;

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Unknown id.");
export const idSchema = uuid;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => (v === "" ? null : v));

/** "" → null; "4" → 4. Whole numbers 0–50. */
const optionalCount = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d{1,2}$/.test(v) && Number(v) <= 50), `Enter the number of ${label} (0–50).`)
    .transform((v) => (v === "" ? null : Number(v)));

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Enter a web address.")
  .max(100, "Keep it under 100 characters.")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case letters, numbers and single hyphens only.");

/** Details and website settings. */
export const propertyDetailsSchema = z
  .object({
    name: z.string().trim().min(1, "Enter the property's name.").max(100, "Keep it under 100 characters."),
    slug: slugSchema,
    addressLine: optionalText(200),
    suburb: optionalText(80),
    town: optionalText(80),
    region: z.enum(propertyRegions, "Choose a region."),
    bedrooms: optionalCount("bedrooms"),
    bathrooms: optionalCount("bathrooms"),
    sleeps: optionalCount("guests"),
    summary: optionalText(600),
    /** One highlight per line in the form. */
    highlights: z
      .string()
      .max(2000)
      .transform((v) =>
        v
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      )
      .refine((list) => list.length <= MAX_HIGHLIGHTS, `Keep it to ${MAX_HIGHLIGHTS} highlights.`)
      .refine((list) => list.every((h) => h.length <= 60), "Keep each highlight under 60 characters."),
    showOnWebsite: z.boolean(),
    featured: z.boolean(),
  })
  .refine((p) => !p.featured || p.showOnWebsite, {
    path: ["featured"],
    message: "Show the property on the website before featuring it.",
  });
export type PropertyDetailsInput = z.input<typeof propertyDetailsSchema>;
export type PropertyDetails = z.output<typeof propertyDetailsSchema>;

/** "18" or "18.5" → 1800 or 1850 basis points. */
export function percentToBps(text: string): number | null {
  const v = text.trim().replace(/%$/, "").trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(v)) return null;
  const [whole, fraction = ""] = v.split(".");
  const bps = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return bps <= 10000 ? bps : null;
}

/** 1850 → "18.5". */
export function bpsToPercent(bps: number): string {
  const whole = Math.floor(bps / 100);
  const fraction = String(bps % 100).padStart(2, "0").replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}

/** "120", "120.5" or "$1,120.50" → cents. Null if not a money amount. */
export function dollarsToCents(text: string): number | null {
  const v = text.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return null;
  const [whole, fraction = ""] = v.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** 12050 → "120.50". */
export function centsToDollars(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

export const propertyFeesSchema = z.object({
  managementFeePercent: z
    .string()
    .refine((v) => v.trim() === "" || percentToBps(v) !== null, "Enter a percentage from 0 to 100, e.g. 18 or 18.5.")
    .transform((v) => (v.trim() === "" ? null : percentToBps(v)!)),
  /** GST-inclusive, as charged. The GST part is worked out by src/lib/gst.ts. */
  cleaningFee: z
    .string()
    .refine((v) => v.trim() === "" || dollarsToCents(v) !== null, "Enter an amount in dollars, e.g. 120 or 120.50.")
    .transform((v) => (v.trim() === "" ? null : dollarsToCents(v)!)),
});
export type PropertyFeesInput = z.input<typeof propertyFeesSchema>;

/** Who owns the property, and their shares. Shares must add up to 100%. */
export const propertyOwnersSchema = z
  .object({
    owners: z
      .array(
        z.object({
          ownerId: uuid,
          sharePercent: z
            .string()
            .refine((v) => {
              const bps = percentToBps(v);
              return bps !== null && bps >= 1;
            }, "Enter a share from 0.01 to 100.")
            .transform((v) => percentToBps(v)!),
        }),
      )
      .max(10, "Up to 10 owners."),
  })
  .refine((v) => new Set(v.owners.map((o) => o.ownerId)).size === v.owners.length, {
    path: ["owners"],
    message: "Each owner can be added once.",
  })
  .refine((v) => v.owners.length === 0 || v.owners.reduce((sum, o) => sum + o.sharePercent, 0) === 10000, {
    path: ["owners"],
    message: "The shares must add up to 100%.",
  });
export type PropertyOwnersInput = z.input<typeof propertyOwnersSchema>;

export const listingChannels = ["airbnb", "bookabach", "trademe"] as const;
export type ListingChannel = (typeof listingChannels)[number];

export const listingChannelInfo: Record<ListingChannel, { label: string; hosts: string[]; example: string }> = {
  airbnb: { label: "Airbnb", hosts: ["airbnb.co.nz", "airbnb.com"], example: "https://www.airbnb.co.nz/rooms/12345" },
  bookabach: { label: "Bookabach", hosts: ["bookabach.co.nz"], example: "https://www.bookabach.co.nz/12345" },
  trademe: { label: "Trade Me", hosts: ["trademe.co.nz"], example: "https://www.trademe.co.nz/a/property/holiday-homes/12345" },
};

/** True when the address is https and on the booking site's own domain. */
export function isChannelUrl(channel: ListingChannel, value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return listingChannelInfo[channel].hosts.some((h) => host === h || host.endsWith(`.${h}`));
}

const listingSchema = (channel: ListingChannel) =>
  z
    .object({ url: z.string().trim().max(500, "That address is too long."), active: z.boolean() })
    .refine((l) => l.url === "" || isChannelUrl(channel, l.url), {
      path: ["url"],
      message: `Paste the listing's ${listingChannelInfo[channel].label} address, starting https://`,
    });

export const bookingLinksSchema = z.object({
  airbnb: listingSchema("airbnb"),
  bookabach: listingSchema("bookabach"),
  trademe: listingSchema("trademe"),
});
export type BookingLinksInput = z.input<typeof bookingLinksSchema>;

/** Door code, Wi-Fi password and access notes. Encrypted before saving. "" clears a value. */
export const propertyAccessSchema = z.object({
  doorCode: z.string().trim().max(100, "Keep it under 100 characters."),
  wifiPassword: z.string().trim().max(200, "Keep it under 200 characters."),
  notes: z.string().trim().max(2000, "Keep it under 2000 characters."),
});
export type PropertyAccessInput = z.input<typeof propertyAccessSchema>;

export const photoAltSchema = z
  .string()
  .trim()
  .min(1, "Describe the photo for people who can't see it.")
  .max(200, "Keep it under 200 characters.");

/** properties/<property id>/<random id>.webp */
export function isPhotoPath(propertyId: string, path: string): boolean {
  return (
    /^properties\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg|png)$/.test(path) && path.startsWith(`properties/${propertyId}/`)
  );
}
