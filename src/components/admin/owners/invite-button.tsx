"use client";

import { useState, useTransition } from "react";
import { SendIcon } from "lucide-react";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { inviteOwner } from "@/lib/owners/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import type { PortalStatus } from "@/lib/validation/owners";

export function InviteButton({ id, status }: { id: string; status: PortalStatus["kind"] }) {
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const label = status === "active" ? "Send login link" : status === "invited" ? "Send the invite again" : "Invite to the portal";
  return (
    <div className="grid gap-3">
      <Button
        type="button"
        className="w-fit"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await inviteOwner(id)))}
      >
        <SendIcon aria-hidden="true" /> {pending ? "Sending…" : label}
      </Button>
      <FormStatus result={result} />
    </div>
  );
}
