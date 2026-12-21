"use client";

import { useState, useTransition } from "react";
import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { setPropertyArchived } from "@/lib/properties/admin-actions";
import type { FormResult } from "@/lib/validation/auth";

export function ArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const toggle = () => {
    if (!archived && !window.confirm("Archive this property? It leaves the website and owners' lists, but its history is kept.")) return;
    startTransition(async () => setResult(await setPropertyArchived(id, !archived)));
  };
  return (
    <div className="grid gap-3">
      <Button type="button" variant="outline" className="w-fit" onClick={toggle} disabled={pending}>
        {archived ? <ArchiveRestoreIcon aria-hidden="true" /> : <ArchiveIcon aria-hidden="true" />}
        {pending ? "Saving…" : archived ? "Restore property" : "Archive property"}
      </Button>
      <FormStatus result={result} />
    </div>
  );
}
