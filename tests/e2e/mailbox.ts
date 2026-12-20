/**
 * Reads login emails from the local Supabase mailbox (Mailpit), which catches every
 * email the local stack sends. Never used against a real project.
 */
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type MessageSummary = { ID: string; Created: string };

export async function clearMailbox() {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: "DELETE" });
}

/** Waits for the newest email to `to` and returns the first /auth/confirm link in it. */
export async function latestLoginLink(to: string, timeoutMs = 15_000): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const { messages } = (await res.json()) as { messages: MessageSummary[] };
    if (messages.length > 0) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json();
      const match = /href="([^"]*\/auth\/confirm[^"]*)"/.exec(msg.HTML as string);
      if (match) return match[1].replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No login email for ${to}`);
}

export async function countMessagesTo(to: string): Promise<number> {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
  const { messages } = (await res.json()) as { messages: MessageSummary[] };
  return messages.length;
}
