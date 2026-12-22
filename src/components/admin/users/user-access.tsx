"use client";

import { useState, useTransition } from "react";
import { SendIcon, UserCheckIcon, UserXIcon } from "lucide-react";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { sendUserLink, setUserAccess } from "@/lib/users/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import type { UserStatus } from "@/lib/validation/users";

/** Send an invite or login link, and turn access off or on. Not shown for your own login. */
export function UserAccess({ id, name, status }: { id: string; name: string; status: UserStatus["kind"] }) {
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<FormResult>) => startTransition(async () => setResult(await action()));
  const off = status === "off";
  const linkLabel = status === "active" ? "Send login link" : status === "invited" ? "Send the invite again" : "Send the invite";

  const toggle = () => {
    if (!off && !window.confirm(`Turn off access for ${name}? They're signed out straight away and can't log in until you turn it back on.`)) return;
    run(() => setUserAccess(id, off));
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        {!off && (
          <Button type="button" disabled={pending} onClick={() => run(() => sendUserLink(id))}>
            <SendIcon aria-hidden="true" /> {linkLabel}
          </Button>
        )}
        <Button type="button" variant={off ? "default" : "outline"} disabled={pending} onClick={toggle}>
          {off ? <UserCheckIcon aria-hidden="true" /> : <UserXIcon aria-hidden="true" />}
          {off ? "Turn access back on" : "Turn off access"}
        </Button>
      </div>
      <FormStatus result={result} />
    </div>
  );
}
