"use server";

import { headers } from "next/headers";
import { after } from "next/server";

import { getSiteSettings } from "@/lib/content/get-content";
import { buildLeadAlert } from "@/lib/email/lead-alert";
import { sendEmail } from "@/lib/email/send";
import { publicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { type AppraisalInput, appraisalSchema } from "@/lib/validation/appraisal";
import {
  clientIp,
  firstName,
  hashSubmitter,
  isHoneypotFilled,
  isRateLimited,
  sourcePath,
  windowStart,
} from "./intake";

/**
 * The website's "Get a rental appraisal" form.
 *
 * Anyone can call this, so it checks everything itself: the form schema, the honeypot
 * and the rate limit. Only then does it save the lead with the secret key (the public
 * has no insert permission on `leads`). The alert email is sent after the response, so
 * the visitor isn't kept waiting; if it fails, the lead is still saved and the admin
 * Leads page shows it as not emailed.
 *
 * Never log a lead's details: they are personal information.
 */

export type AppraisalResult =
  | { ok: true; firstName: string }
  | {
      ok: false;
      message: string;
      fieldErrors?: Partial<Record<keyof AppraisalInput, string>>;
    };

const tryAgain: AppraisalResult = {
  ok: false,
  message: "Sorry, that didn't send. Please try again, or email or phone us instead.",
};

export async function submitAppraisal(input: unknown): Promise<AppraisalResult> {
  const parsed = appraisalSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof AppraisalInput, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof AppraisalInput | undefined;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, message: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;
  const thanks: AppraisalResult = { ok: true, firstName: firstName(data.name) };

  // A bot filled in the hidden field: say thanks, save nothing.
  if (isHoneypotFilled(data.website)) return thanks;

  const requestHeaders = await headers();
  const supabase = createAdminClient();

  // Rate limit by a salted hash of the IP address.
  const salt = process.env.LEAD_HASH_SALT;
  const ip = clientIp(requestHeaders);
  let submitterHash: string | null = null;
  if (!salt) {
    console.error("LEAD_HASH_SALT is not set: the appraisal form's rate limit is off. See .env.example.");
  } else if (ip) {
    submitterHash = hashSubmitter(ip, salt);
    const { count, error } = await supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("submitter_hash", submitterHash)
      .gte("created_at", windowStart(new Date()));
    if (error) {
      console.error("submitAppraisal: rate-limit check failed", error.code);
      return tryAgain;
    }
    if (isRateLimited(count ?? 0)) {
      return {
        ok: false,
        message: "We've had several requests from you in the last hour. Please try again later, or email or phone us.",
      };
    }
  }

  // Version 1 has one organisation.
  const { data: organisation, error: orgError } = await supabase
    .from("organisations")
    .select("id")
    .order("created_at")
    .limit(1)
    .single();
  if (orgError) {
    console.error("submitAppraisal: no organisation", orgError.code);
    return tryAgain;
  }

  const { data: lead, error } = await supabase
    .from("leads")
    .insert({
      organisation_id: organisation.id,
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      address: data.address,
      region: data.region,
      bedrooms: data.bedrooms,
      current_use: data.currentUse,
      message: data.message || null,
      submitter_hash: submitterHash,
      source_page: sourcePath(requestHeaders.get("referer")),
    })
    .select("id, created_at")
    .single();
  if (error) {
    console.error("submitAppraisal: insert failed", error.code);
    return tryAgain;
  }

  after(() => notifyAdmin(lead.id, lead.created_at, data));
  return thanks;
}

/** Emails the lead to the contact email set in the CMS, then records that it was sent. */
async function notifyAdmin(id: string, createdAt: string, data: AppraisalInput) {
  const settings = await getSiteSettings();
  if (settings.isPlaceholder) {
    // The contact email is still the placeholder: nobody would receive it.
    console.warn("Lead alert not sent: set the contact email in Website > Contact details.");
    return;
  }

  const alert = buildLeadAlert(
    {
      id,
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      address: data.address,
      region: data.region,
      bedrooms: data.bedrooms,
      currentUse: data.currentUse,
      message: data.message || null,
      createdAt,
    },
    publicEnv.siteUrl,
  );
  const result = await sendEmail({
    to: settings.contactEmail,
    replyTo: data.email,
    idempotencyKey: `lead-alert/${id}`,
    ...alert,
  });

  if (result.status === "sent") {
    const { error } = await createAdminClient()
      .from("leads")
      .update({ notified_at: new Date().toISOString() })
      .eq("id", id);
    if (error) console.error("Lead alert sent, but recording it failed", error.code);
  } else if (result.status === "failed") {
    console.error("Lead alert email failed", result.reason);
  }
}
