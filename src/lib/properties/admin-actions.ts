"use server";

import { updateTag } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { decryptOptional, encryptOptional, secretContext } from "@/lib/crypto/secret";
import { splitInclusive } from "@/lib/gst";
import { createClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import {
  MAX_PHOTOS,
  bookingLinksSchema,
  idSchema,
  isPhotoPath,
  listingChannels,
  photoAltSchema,
  propertyAccessSchema,
  propertyDetailsSchema,
  propertyFeesSchema,
  propertyOwnersSchema,
} from "@/lib/validation/properties";
import { propertyTags } from "./photos";

/**
 * Admin Server Actions for properties. Each one checks the admin again (Data Access
 * Layer) and writes with the signed-in client, so row-level security applies as well.
 * Access codes are encrypted here before saving and never logged.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };
const invalid: FormResult = { ok: false, message: "Some fields need fixing first." };
const unknown: FormResult = { ok: false, message: "Unknown property." };

/** Refreshes the website's cached property pages (and re-renders the admin page). */
function refreshWebsite(...slugs: (string | null | undefined)[]) {
  updateTag(propertyTags.all);
  for (const slug of new Set(slugs)) if (slug) updateTag(propertyTags.one(slug));
}

function detailsRow(d: ReturnType<typeof propertyDetailsSchema.parse>) {
  return {
    name: d.name,
    slug: d.slug,
    address_line: d.addressLine,
    suburb: d.suburb,
    town: d.town,
    region: d.region,
    bedrooms: d.bedrooms,
    bathrooms: d.bathrooms,
    sleeps: d.sleeps,
    summary: d.summary,
    highlights: d.highlights,
    show_on_website: d.showOnWebsite,
    featured: d.featured,
  };
}

const slugTaken: FormResult = { ok: false, message: "Another property already uses that web address. Choose another." };

export type CreatePropertyResult = FormResult & { id?: string };

export async function createProperty(values: unknown): Promise<CreatePropertyResult> {
  const admin = await requireAdmin();
  const parsed = propertyDetailsSchema.safeParse(values);
  if (!parsed.success) return invalid;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .insert({ organisation_id: admin.organisationId, ...detailsRow(parsed.data) })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") return slugTaken;
    console.error("createProperty failed", error.code);
    return failed;
  }
  const { error: accessError } = await supabase
    .from("property_access")
    .insert({ property_id: data.id, organisation_id: admin.organisationId });
  if (accessError) console.error("createProperty access row failed", accessError.code);

  refreshWebsite(parsed.data.slug);
  return { ok: true, message: "Property added.", id: data.id };
}

export async function savePropertyDetails(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = propertyDetailsSchema.safeParse(values);
  if (!parsed.success) return invalid;

  const supabase = await createClient();
  const { data: before } = await supabase.from("properties").select("slug").eq("id", id).maybeSingle();
  if (!before) return unknown;
  const { error } = await supabase.from("properties").update(detailsRow(parsed.data)).eq("id", id);
  if (error) {
    if (error.code === "23505") return slugTaken;
    console.error("savePropertyDetails failed", error.code);
    return failed;
  }
  refreshWebsite(before.slug, parsed.data.slug);
  return {
    ok: true,
    message: parsed.data.showOnWebsite ? "Saved. The website now shows these details." : "Saved. This property isn't on the website.",
  };
}

export async function savePropertyFees(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = propertyFeesSchema.safeParse(values);
  if (!parsed.success) return invalid;

  // The cleaning fee is entered GST-inclusive; GST is stored separately (src/lib/gst.ts).
  const cleaning = parsed.data.cleaningFee === null ? null : splitInclusive(parsed.data.cleaningFee);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .update({
      management_fee_bps: parsed.data.managementFeePercent,
      cleaning_fee_cents: cleaning?.totalCents ?? null,
      cleaning_fee_gst_cents: cleaning?.gstCents ?? null,
    })
    .eq("id", id)
    .select("id");
  if (error || data.length !== 1) {
    console.error("savePropertyFees failed", error?.code ?? "no row");
    return failed;
  }
  updateTag(propertyTags.all);
  return { ok: true, message: "Fees saved." };
}

export async function savePropertyOwners(id: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = propertyOwnersSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? invalid.message };

  const supabase = await createClient();
  const ownerIds = parsed.data.owners.map((o) => o.ownerId);
  if (ownerIds.length > 0) {
    const { data: found, error } = await supabase
      .from("owners")
      .select("id")
      .eq("organisation_id", admin.organisationId)
      .in("id", ownerIds);
    if (error || found.length !== ownerIds.length) return { ok: false, message: "One of those owners no longer exists." };
  }

  // Remove owners no longer listed, then save the rest with their shares.
  let remove = supabase.from("property_owners").delete().eq("property_id", id);
  if (ownerIds.length > 0) remove = remove.not("owner_id", "in", `(${ownerIds.join(",")})`);
  const { error: removeError } = await remove;
  if (removeError) {
    console.error("savePropertyOwners remove failed", removeError.code);
    return failed;
  }
  if (ownerIds.length > 0) {
    const { error } = await supabase.from("property_owners").upsert(
      parsed.data.owners.map((o) => ({
        property_id: id,
        owner_id: o.ownerId,
        organisation_id: admin.organisationId,
        share_bps: o.sharePercent,
      })),
      { onConflict: "property_id,owner_id" },
    );
    if (error) {
      console.error("savePropertyOwners failed", error.code);
      return failed;
    }
  }
  updateTag(propertyTags.all);
  return { ok: true, message: ownerIds.length > 0 ? "Owners saved. They see this property in their portal." : "Owners removed." };
}

export async function saveBookingLinks(id: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = bookingLinksSchema.safeParse(values);
  if (!parsed.success) return invalid;

  const supabase = await createClient();
  const { data: property } = await supabase.from("properties").select("slug").eq("id", id).maybeSingle();
  if (!property) return unknown;

  for (const channel of listingChannels) {
    const link = parsed.data[channel];
    // A cleared link is switched off rather than deleted: in Milestone 4 the same row
    // holds the listing's iCal feed.
    const { error } = await supabase.from("channel_listings").upsert(
      {
        organisation_id: admin.organisationId,
        property_id: id,
        channel,
        public_url: link.url || null,
        active: link.url ? link.active : false,
      },
      { onConflict: "property_id,channel" },
    );
    if (error) {
      console.error("saveBookingLinks failed", error.code);
      return failed;
    }
  }
  refreshWebsite(property.slug);
  return { ok: true, message: "Booking links saved." };
}

export type AccessValues = { doorCode: string; wifiPassword: string; notes: string };

/** Decrypts the access details for the admin who asked to see them. */
export async function revealPropertyAccess(id: string): Promise<FormResult & { values?: AccessValues }> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("property_access")
    .select("door_code_encrypted, wifi_password_encrypted, notes_encrypted")
    .eq("property_id", id)
    .maybeSingle();
  if (error) return { ok: false, message: "Couldn't load the access details." };
  return {
    ok: true,
    values: {
      doorCode: decryptOptional(data?.door_code_encrypted, secretContext.doorCode(id)) ?? "",
      wifiPassword: decryptOptional(data?.wifi_password_encrypted, secretContext.wifiPassword(id)) ?? "",
      notes: decryptOptional(data?.notes_encrypted, secretContext.accessNotes(id)) ?? "",
    },
  };
}

export async function savePropertyAccess(id: string, values: unknown): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const parsed = propertyAccessSchema.safeParse(values);
  if (!parsed.success) return invalid;

  let row;
  try {
    row = {
      property_id: id,
      organisation_id: admin.organisationId,
      door_code_encrypted: encryptOptional(parsed.data.doorCode, secretContext.doorCode(id)),
      wifi_password_encrypted: encryptOptional(parsed.data.wifiPassword, secretContext.wifiPassword(id)),
      notes_encrypted: encryptOptional(parsed.data.notes, secretContext.accessNotes(id)),
    };
  } catch {
    console.error("savePropertyAccess: encryption key missing or invalid");
    return { ok: false, message: "Access details can't be saved until the encryption key is set up (see README)." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("property_access").upsert(row, { onConflict: "property_id" });
  if (error) {
    console.error("savePropertyAccess failed", error.code);
    return failed;
  }
  updateTag(propertyTags.all);
  return { ok: true, message: "Access details saved (encrypted)." };
}

export async function setPropertyArchived(id: string, archived: boolean): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("slug");
  if (error || data.length !== 1) {
    console.error("setPropertyArchived failed", error?.code ?? "no row");
    return failed;
  }
  refreshWebsite(data[0].slug);
  return {
    ok: true,
    message: archived
      ? "Archived. It's off the website and owners' lists; its history is kept."
      : "Restored. Check the website setting if it should be shown again.",
  };
}

// Photos ---------------------------------------------------------------------------

async function photoProperty(photoId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("property_photos")
    .select("id, property_id, storage_path, is_cover, properties(slug)")
    .eq("id", photoId)
    .maybeSingle();
  return { supabase, photo: data };
}

/** Saves photos already uploaded to Storage by the admin's browser. */
export async function addPropertyPhotos(id: string, photos: { path: string; alt: string }[]): Promise<FormResult> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(id).success) return unknown;
  if (!Array.isArray(photos) || photos.length === 0) return invalid;
  const alts = photos.map((p) => photoAltSchema.safeParse(p?.alt));
  if (alts.some((a) => !a.success) || photos.some((p) => typeof p?.path !== "string" || !isPhotoPath(id, p.path))) {
    return invalid;
  }

  const supabase = await createClient();
  const { data: property } = await supabase.from("properties").select("slug").eq("id", id).maybeSingle();
  if (!property) return unknown;
  const { data: existing, error: readError } = await supabase
    .from("property_photos")
    .select("sort_order, is_cover")
    .eq("property_id", id);
  if (readError) return failed;
  if (existing.length + photos.length > MAX_PHOTOS) {
    await supabase.storage.from("property-photos").remove(photos.map((p) => p.path));
    return { ok: false, message: `A property can have up to ${MAX_PHOTOS} photos.` };
  }

  const start = existing.reduce((max, p) => Math.max(max, p.sort_order), -1) + 1;
  const hasCover = existing.some((p) => p.is_cover);
  const { error } = await supabase.from("property_photos").insert(
    photos.map((p, i) => ({
      organisation_id: admin.organisationId,
      property_id: id,
      storage_path: p.path,
      alt_text: alts[i].data!,
      sort_order: start + i,
      is_cover: !hasCover && i === 0,
    })),
  );
  if (error) {
    console.error("addPropertyPhotos failed", error.code);
    await supabase.storage.from("property-photos").remove(photos.map((p) => p.path));
    return failed;
  }
  refreshWebsite(property.slug);
  return { ok: true, message: photos.length === 1 ? "Photo added." : `${photos.length} photos added.` };
}

export async function updatePhotoAlt(photoId: string, alt: string): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(photoId).success) return invalid;
  const parsed = photoAltSchema.safeParse(alt);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]!.message };
  const { supabase, photo } = await photoProperty(photoId);
  if (!photo) return invalid;
  const { error } = await supabase.from("property_photos").update({ alt_text: parsed.data }).eq("id", photoId);
  if (error) return failed;
  refreshWebsite(photo.properties?.slug);
  return { ok: true, message: "Description saved." };
}

export async function setCoverPhoto(photoId: string): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(photoId).success) return invalid;
  const { supabase, photo } = await photoProperty(photoId);
  if (!photo) return invalid;
  // Clear the old cover first: a property can only have one.
  const { error: clearError } = await supabase
    .from("property_photos")
    .update({ is_cover: false })
    .eq("property_id", photo.property_id)
    .eq("is_cover", true);
  const { error } = clearError
    ? { error: clearError }
    : await supabase.from("property_photos").update({ is_cover: true }).eq("id", photoId);
  if (error) {
    console.error("setCoverPhoto failed", error.code);
    return failed;
  }
  refreshWebsite(photo.properties?.slug);
  return { ok: true, message: "Cover photo set." };
}

export async function movePhoto(photoId: string, direction: "up" | "down"): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(photoId).success || (direction !== "up" && direction !== "down")) return invalid;
  const { supabase, photo } = await photoProperty(photoId);
  if (!photo) return invalid;
  const { data: all, error } = await supabase
    .from("property_photos")
    .select("id, sort_order")
    .eq("property_id", photo.property_id)
    .order("sort_order")
    .order("created_at");
  if (error) return failed;
  const order = all.map((p) => p.id);
  const from = order.indexOf(photoId);
  const to = direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= order.length) return { ok: true };
  [order[from], order[to]] = [order[to], order[from]];
  for (const [index, id] of order.entries()) {
    if (all.find((p) => p.id === id)!.sort_order === index) continue;
    const { error: updateError } = await supabase.from("property_photos").update({ sort_order: index }).eq("id", id);
    if (updateError) return failed;
  }
  refreshWebsite(photo.properties?.slug);
  return { ok: true, message: "Photo moved." };
}

export async function deletePhoto(photoId: string): Promise<FormResult> {
  await requireAdmin();
  if (!idSchema.safeParse(photoId).success) return invalid;
  const { supabase, photo } = await photoProperty(photoId);
  if (!photo) return invalid;
  const { error } = await supabase.from("property_photos").delete().eq("id", photoId);
  if (error) {
    console.error("deletePhoto failed", error.code);
    return failed;
  }
  await supabase.storage.from("property-photos").remove([photo.storage_path]);
  // The next photo becomes the cover.
  if (photo.is_cover) {
    const { data: next } = await supabase
      .from("property_photos")
      .select("id")
      .eq("property_id", photo.property_id)
      .order("sort_order")
      .limit(1)
      .maybeSingle();
    if (next) await supabase.from("property_photos").update({ is_cover: true }).eq("id", next.id);
  }
  refreshWebsite(photo.properties?.slug);
  return { ok: true, message: "Photo deleted." };
}
