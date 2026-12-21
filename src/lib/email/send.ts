import "server-only";

import { Resend } from "resend";

/**
 * Sends email through Resend. Server only: it reads RESEND_API_KEY.
 *
 * With no API key (local development and CI) nothing is sent and the result is
 * "skipped", so the rest of the app works without an email account.
 * Never log a message's recipients or content: they hold personal details.
 */

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Resend ignores a repeat send with the same key for 24 hours (no double emails on retry). */
  idempotencyKey?: string;
};

export type SendResult =
  | { status: "sent"; id: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; reason: string };

export type EmailConfig = { apiKey: string | undefined; from: string };

/** Until your own domain is verified in Resend, its test sender is the only one allowed. */
export const DEFAULT_FROM = "PlaceKeeper <onboarding@resend.dev>";

export function emailConfigFromEnv(): EmailConfig {
  return { apiKey: process.env.RESEND_API_KEY || undefined, from: process.env.EMAIL_FROM || DEFAULT_FROM };
}

type Sender = Pick<Resend["emails"], "send">;

export async function sendEmail(
  message: EmailMessage,
  config: EmailConfig = emailConfigFromEnv(),
  makeSender: (apiKey: string) => Sender = (apiKey) => new Resend(apiKey).emails,
): Promise<SendResult> {
  if (!config.apiKey) return { status: "skipped", reason: "RESEND_API_KEY is not set" };

  try {
    const { data, error } = await makeSender(config.apiKey).send(
      {
        from: config.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
        replyTo: message.replyTo,
      },
      message.idempotencyKey ? { idempotencyKey: message.idempotencyKey } : undefined,
    );
    if (error || !data) return { status: "failed", reason: error?.name ?? "no response" };
    return { status: "sent", id: data.id };
  } catch (error) {
    return { status: "failed", reason: error instanceof Error ? error.name : "unknown error" };
  }
}
