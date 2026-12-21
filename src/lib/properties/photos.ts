import { publicEnv } from "@/lib/env";

/** Public URL of a file in the `property-photos` bucket. */
export function propertyPhotoUrl(path: string): string {
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/property-photos/${path}`;
}

/** A new random file name in the property's folder. */
export function newPhotoPath(propertyId: string): string {
  return `properties/${propertyId}/${crypto.randomUUID()}.webp`;
}

export const propertyTags = {
  /** Every public read of properties carries this tag; any admin change refreshes it. */
  all: "properties",
  one: (slug: string) => `property:${slug}`,
} as const;
