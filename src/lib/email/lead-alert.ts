import { appraisalUses } from "@/content/site";
import { formatTimestampNZ } from "@/lib/format";

import { escapeHtml } from "./escape";

/**
 * The email you get when someone asks for an appraisal on the website.
 * Plain HTML with inline styles (what email apps understand), plus a text version.
 * Every value from the form is escaped.
 */

export type LeadForAlert = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  region: string | null;
  bedrooms: string | null;
  currentUse: string | null;
  message: string | null;
  createdAt: string;
};

export type LeadAlert = { subject: string; html: string; text: string };

const currentUseLabel = (value: string | null) =>
  appraisalUses.find((u) => u.value === value)?.label ?? value ?? "";

/** One line, for the subject: no line breaks, at most 120 characters. */
const oneLine = (value: string, max: number) => value.replace(/\s+/g, " ").trim().slice(0, max);

export function buildLeadAlert(lead: LeadForAlert, siteUrl: string): LeadAlert {
  const leadUrl = `${siteUrl.replace(/\/$/, "")}/admin/leads/${lead.id}`;
  const received = formatTimestampNZ(lead.createdAt);

  const rows: [string, string][] = [
    ["Name", lead.name],
    ["Email", lead.email],
    ["Phone", lead.phone || "Not given"],
    ["Property address", lead.address ?? ""],
    ["Region", lead.region ?? ""],
    ["Bedrooms", lead.bedrooms ?? ""],
    ["Used now as", currentUseLabel(lead.currentUse)],
    ["Received", received],
  ];

  const subject = oneLine(
    `New appraisal request: ${lead.name}${lead.region ? `, ${lead.region}` : ""}`,
    120,
  );

  const text = [
    "Someone has asked for a free rental appraisal on the website.",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    lead.message || "(none)",
    "",
    `Open the lead: ${leadUrl}`,
    "Reply to this email to answer them directly.",
  ].join("\n");

  const cell = "padding:8px 12px;border-bottom:1px solid #e4dccf;vertical-align:top;";
  const tableRows = rows
    .map(
      ([label, value]) =>
        `<tr><th scope="row" style="${cell}text-align:left;font-weight:600;white-space:nowrap;">${escapeHtml(label)}</th><td style="${cell}">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const message = lead.message
    ? `<p style="margin:24px 0 8px;font-weight:600;">Message</p><p style="margin:0;white-space:pre-wrap;">${escapeHtml(lead.message)}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en-NZ">
<body style="margin:0;padding:24px;background:#fbf7f0;color:#121212;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:2px solid #121212;border-radius:16px;padding:24px;">
<p style="margin:0 0 4px;font-size:14px;color:#5a534b;">PlaceKeeper website</p>
<h1 style="margin:0 0 16px;font-size:22px;">New appraisal request</h1>
<table role="presentation" style="width:100%;border-collapse:collapse;">${tableRows}</table>
${message}
<p style="margin:24px 0 0;"><a href="${escapeHtml(leadUrl)}" style="display:inline-block;background:#ff5b3a;color:#121212;border:2px solid #121212;border-radius:999px;padding:10px 20px;font-weight:600;text-decoration:none;">Open the lead</a></p>
<p style="margin:16px 0 0;font-size:14px;color:#5a534b;">Reply to this email to answer ${escapeHtml(lead.name)} directly.</p>
</div>
</body>
</html>`;

  return { subject, html, text };
}
