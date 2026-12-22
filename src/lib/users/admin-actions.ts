"use server";

import { refresh } from "next/cache";

import { requireAdmin } from "@/lib/auth/dal";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, createPublicClient } from "@/lib/supabase/server";
import type { FormResult } from "@/lib/validation/auth";
import { idSchema } from "@/lib/validation/properties";
import { newUserSchema, userDetailsSchema } from "@/lib/validation/users";

/**
 * Admin Server Actions for team users (admin logins). Each checks the admin again, and
 * writes with the signed-in client (RLS on). Only creating and inviting a login uses the
 * secret key, for Supabase Auth's admin API.
 */

const failed: FormResult = { ok: false, message: "That didn't save. Please try again." };
const invalid: FormResult = { ok: false, message: "Some fields need fixing first." };
const unknown: FormResult = { ok: false, message: "Unknown user." };
const tooManyEmails: FormResult = { ok: false, message: "Too many emails were sent. Please wait a few minutes and try again." };

/** A team user this admin may see (RLS), or null. Owner logins are never returned. */
async function findUser(id: string) {
  if (!idSchema.safeParse(id).success) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, deactivated_at")
    .eq("id", id)
    .eq("role", "admin")
    .maybeSingle();
  return data;
}

/** Emails the invite. Works again and again until they've used one. */
async function sendInvite(email: string): Promise<FormResult> {
  const { error } = await createAdminClient().auth.admin.inviteUserByEmail(email, {
    redirectTo: `${publicEnv.siteUrl}/auth/confirm`,
  });
  if (error) {
    console.error("sendInvite failed", { code: error.code, status: error.status });
    return error.status === 429 ? tooManyEmails : { ok: false, message: "The invite didn't send. Please try again." };
  }
  return { ok: true, message: `Invite sent to ${email}. The link works once and expires in one hour; you can send another any time.` };
}

export type AddUserResult = FormResult & { id?: string };

/**
 * Creates an admin login with no password and emails its invite. The role is set (in
 * app_metadata, server-only) before the email goes out, so the link always works. If
 * only the email fails, the user is still added and can be invited from their page.
 */
export async function addUser(values: unknown): Promise<AddUserResult> {
  const admin = await requireAdmin();
  const parsed = newUserSchema.safeParse(values);
  if (!parsed.success) return invalid;
  const { fullName, email, phone } = parsed.data;

  const { data, error } = await createAdminClient().auth.admin.createUser({
    email,
    app_metadata: { role: "admin", organisation_id: admin.organisationId, full_name: fullName },
    // Only chooses the invite email's wording (supabase/templates/invite.html).
    user_metadata: { team: true },
  });
  if (error || !data.user) {
    if (error?.code === "email_exists") {
      return { ok: false, message: "There's already a PlaceKeeper login with that email. Owners need a different email for a team login." };
    }
    console.error("addUser failed", { code: error?.code, status: error?.status });
    return failed;
  }

  if (phone) {
    const supabase = await createClient();
    const { error: phoneError } = await supabase.from("profiles").update({ phone }).eq("id", data.user.id);
    if (phoneError) console.error("addUser phone failed", phoneError.code);
  }

  const invite = await sendInvite(email);
  return { ok: true, message: invite.ok ? invite.message : `User added, but ${invite.message}`, id: data.user.id };
}

export async function saveUserDetails(id: string, values: unknown): Promise<FormResult> {
  await requireAdmin();
  const parsed = userDetailsSchema.safeParse(values);
  if (!parsed.success) return invalid;
  if (!(await findUser(id))) return unknown;

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", id);
  if (error) {
    console.error("saveUserDetails failed", error.code);
    return failed;
  }
  refresh();
  return { ok: true, message: "Saved." };
}

/** Sends the invite again, or a one-time login link if they've already used theirs. */
export async function sendUserLink(id: string): Promise<FormResult> {
  await requireAdmin();
  const user = await findUser(id);
  if (!user) return unknown;
  if (user.deactivated_at) return { ok: false, message: "Turn their access back on first." };

  const { data: login, error: loginError } = await createAdminClient().auth.admin.getUserById(id);
  if (loginError || !login.user) {
    console.error("sendUserLink lookup failed", { code: loginError?.code, status: loginError?.status });
    return { ok: false, message: "The email didn't send. Please try again." };
  }

  if (!login.user.email_confirmed_at) {
    const invite = await sendInvite(user.email);
    if (invite.ok) refresh();
    return invite;
  }

  const { error } = await createPublicClient().auth.signInWithOtp({
    email: user.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${publicEnv.siteUrl}/auth/confirm` },
  });
  if (error) {
    console.error("sendUserLink failed", { code: error.code, status: error.status });
    return error.status === 429 ? tooManyEmails : { ok: false, message: "The login link didn't send. Please try again." };
  }
  return { ok: true, message: `Login link sent to ${user.email}.` };
}

/**
 * Turns a user's access off or on. The database does the rest in the same step: it signs
 * them out everywhere and blocks new logins, and refuses if this is the admin's own login.
 */
export async function setUserAccess(id: string, on: boolean): Promise<FormResult> {
  const admin = await requireAdmin();
  if (id === admin.id) return { ok: false, message: "You can't turn off your own access. Ask another admin." };
  const user = await findUser(id);
  if (!user) return unknown;

  if (on === (user.deactivated_at !== null)) {
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ deactivated_at: on ? null : new Date().toISOString() })
      .eq("id", id);
    if (error) {
      console.error("setUserAccess failed", error.code);
      return failed;
    }
  }
  refresh();
  return { ok: true, message: on ? "Access is back on. They can log in again." : "Access is off, and they've been signed out." };
}
