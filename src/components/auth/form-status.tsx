import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";

import type { FormResult } from "@/lib/validation/auth";

/** Announces a form's result to screen readers and shows it visually. */
export function FormStatus({ result }: { result: FormResult | null }) {
  return (
    <div role="status" aria-live="polite">
      {result?.message && (
        <p
          className={
            result.ok
              ? "flex gap-2 rounded-lg bg-surface p-3 text-sm text-foreground"
              : "flex gap-2 rounded-lg border-2 border-destructive bg-card p-3 text-sm text-foreground"
          }
        >
          {result.ok ? (
            <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          ) : (
            <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          )}
          {result.message}
        </p>
      )}
    </div>
  );
}

const linkErrors: Record<string, string> = {
  link: "That login link has expired or was already used. Enter your email for a new one.",
  "no-access": "This login isn't linked to an owner account yet. Please contact us.",
};

export function linkErrorMessage(code: string | null): FormResult | null {
  return code && linkErrors[code] ? { ok: false, message: linkErrors[code] } : null;
}
