import { escapeHtml } from "./escape";

/**
 * The email an owner gets when their statement is issued. It links to the portal, where
 * they log in to see it: no amounts and no PDF travel by email.
 */
export function buildStatementReady(input: { ownerName: string; monthLabel: string; statementUrl: string }) {
  const first = input.ownerName.split(/\s+/)[0] || input.ownerName;
  const subject = `Your PlaceKeeper statement for ${input.monthLabel} is ready`;
  const text = [
    `Kia ora ${first},`,
    "",
    `Your statement for ${input.monthLabel} is ready in your owner portal, with a PDF to download.`,
    "",
    `See your statement: ${input.statementUrl}`,
    "",
    "You'll be asked to log in with a link sent to this email address.",
    "",
    "PlaceKeeper",
  ].join("\n");
  const html = `<!doctype html><html lang="en-NZ"><body style="margin:0;background:#FBF7F0;font-family:Arial,sans-serif;color:#121212">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-size:16px;line-height:1.5">Kia ora ${escapeHtml(first)},</p>
<p style="font-size:16px;line-height:1.5">Your statement for <strong>${escapeHtml(input.monthLabel)}</strong> is ready in your owner portal, with a PDF to download.</p>
<p style="margin:28px 0"><a href="${escapeHtml(input.statementUrl)}" style="background:#FF5B3A;color:#121212;border:2px solid #121212;border-radius:999px;padding:12px 22px;font-weight:bold;text-decoration:none;display:inline-block">See your statement</a></p>
<p style="font-size:14px;line-height:1.5;color:#5A534B">You'll be asked to log in with a link sent to this email address.</p>
<p style="font-size:14px;color:#5A534B">PlaceKeeper</p>
</div></body></html>`;
  return { subject, text, html };
}
