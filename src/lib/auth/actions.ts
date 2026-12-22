"use server";

import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  magicLinkSchema,
  passwordLoginSchema,
  type FormResult,
  type MagicLinkInput,
  type PasswordLoginInput,
} from "@/lib/validation/auth";
import { ownPasswordSchema } from "@/lib/validation/users";
import { requireAdmin } from "./dal";
import { ADMIN_HOME, safeNextPath } from "./route-access";

/**
 * Owner login: emails a one-time login link. Only existing (invited) logins get one,
 * and the reply is the same either way, so the form can't be used to find out who is
 * an owner.
 */
export async function sendMagicLink(input: MagicLinkInput): Promise<FormResult> {
  const parsed = magicLinkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${publicEnv.siteUrl}/auth/confirm`,
    },
  });

  if (error?.status === 429) {
    return { ok: false, message: "Too many login emails were sent. Please wait a few minutes and try again." };
  }
  // Any other error (including "no such login") gets the same reply. Never log the email.
  if (error && error.code !== "otp_disabled" && error.code !== "user_not_found") {
    console.error("Magic link request failed", { code: error.code, status: error.status });
  }
  return {
    ok: true,
    message: "If that email belongs to a PlaceKeeper owner, a login link is on its way. It works once and expires in one hour.",
  };
}

const wrongDetails: FormResult = { ok: false, message: "That email and password don't match an admin login." };

/** Admin login: email and password. Signs out again if the login isn't an admin. */
export async function signInAdmin(input: PasswordLoginInput, next?: string): Promise<FormResult> {
  const parsed = passwordLoginSchema.safeParse(input);
  if (!parsed.success) return wrongDetails;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error?.status === 429) {
    return { ok: false, message: "Too many attempts. Please wait a few minutes and try again." };
  }
  if (error || !data.user) return wrongDetails;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut({ scope: "local" });
    return wrongDetails;
  }

  const target = safeNextPath(next, ADMIN_HOME);
  redirect(target.startsWith(ADMIN_HOME) ? target : ADMIN_HOME);
}

/** Sets the signed-in admin's own password: after an invite, or any time later. */
export async function setOwnPassword(values: unknown): Promise<FormResult> {
  await requireAdmin();
  const parsed = ownPasswordSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Some fields need fixing first." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { ok: false, message: "That's already your password. Choose a different one." };
    if (error.code === "weak_password") return { ok: false, message: "That password is too easy to guess. Choose a different one." };
    if (error.code === "reauthentication_needed") {
      return { ok: false, message: "For safety, log out and in again, then change your password." };
    }
    console.error("setOwnPassword failed", { code: error.code, status: error.status });
    return { ok: false, message: "Your password didn't save. Please try again." };
  }
  return { ok: true, message: "Password saved. Use it with your email next time you log in." };
}

/** Signs out of this browser and goes back to the website. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  // Leave any website preview too: it is for signed-in admins only.
  (await draftMode()).disable();
  redirect("/");
}
