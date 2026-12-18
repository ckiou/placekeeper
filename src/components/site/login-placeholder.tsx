"use client";

import { useState } from "react";
import { InfoIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// PREVIEW ONLY: real magic-link login with Supabase Auth arrives in Milestone 1.
export function LoginPlaceholder() {
  const [shown, setShown] = useState(false);
  return (
    <form
      className="mt-6 grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setShown(true);
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="login-email">Email</Label>
        <Input id="login-email" type="email" autoComplete="email" inputMode="email" />
      </div>
      <Button type="submit" size="lg">
        Send me a login link
      </Button>
      <div role="status" aria-live="polite">
        {shown && (
          <p className="flex gap-2 rounded-lg bg-surface p-3 text-sm text-accent-foreground">
            <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            This is a website preview. Owner logins arrive in Milestone 1.
          </p>
        )}
      </div>
    </form>
  );
}
