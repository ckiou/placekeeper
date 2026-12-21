import { describe, expect, it, vi } from "vitest";

import { DEFAULT_FROM, emailConfigFromEnv, sendEmail, type EmailMessage } from "./send";

const message: EmailMessage = {
  to: "admin@example.test",
  subject: "Hello",
  html: "<p>Hi</p>",
  text: "Hi",
  replyTo: "visitor@example.test",
  idempotencyKey: "lead-alert/1",
};

describe("sendEmail", () => {
  it("skips sending when there is no API key", async () => {
    const makeSender = vi.fn();
    const result = await sendEmail(message, { apiKey: undefined, from: DEFAULT_FROM }, makeSender);
    expect(result).toEqual({ status: "skipped", reason: "RESEND_API_KEY is not set" });
    expect(makeSender).not.toHaveBeenCalled();
  });

  it("sends through Resend with the sender, reply-to and idempotency key", async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: "email_123" }, error: null });
    const result = await sendEmail(message, { apiKey: "re_test", from: "PlaceKeeper <hi@example.test>" }, () => ({
      send,
    }));
    expect(result).toEqual({ status: "sent", id: "email_123" });
    expect(send).toHaveBeenCalledWith(
      {
        from: "PlaceKeeper <hi@example.test>",
        to: "admin@example.test",
        subject: "Hello",
        html: "<p>Hi</p>",
        text: "Hi",
        replyTo: "visitor@example.test",
      },
      { idempotencyKey: "lead-alert/1" },
    );
  });

  it("reports a failure from Resend without throwing", async () => {
    const send = vi.fn().mockResolvedValue({ data: null, error: { name: "validation_error", message: "bad" } });
    expect(await sendEmail(message, { apiKey: "re_test", from: DEFAULT_FROM }, () => ({ send }))).toEqual({
      status: "failed",
      reason: "validation_error",
    });
  });

  it("reports a network error without throwing", async () => {
    const send = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    expect(await sendEmail(message, { apiKey: "re_test", from: DEFAULT_FROM }, () => ({ send }))).toEqual({
      status: "failed",
      reason: "TypeError",
    });
  });

  it("uses Resend's test sender until EMAIL_FROM is set", () => {
    vi.stubEnv("EMAIL_FROM", "");
    vi.stubEnv("RESEND_API_KEY", "");
    expect(emailConfigFromEnv()).toEqual({ apiKey: undefined, from: DEFAULT_FROM });
    vi.unstubAllEnvs();
  });
});
