"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateLead } from "@/lib/leads/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { leadStatusLabels, leadStatuses, leadUpdateSchema, type LeadUpdateInput } from "@/lib/validation/leads";

/** The lead's status and your private notes. */
export function LeadForm({ id, initialValues }: { id: string; initialValues: LeadUpdateInput }) {
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeadUpdateInput>({ resolver: zodResolver(leadUpdateSchema), defaultValues: initialValues });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setResult(null);
      const res = await updateLead(id, values);
      setResult(res);
      if (res.ok) reset(values);
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid content-start gap-5 self-start rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <div className="grid gap-2">
        <Label htmlFor="lead-status">Status</Label>
        <select
          id="lead-status"
          className="h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
          {...register("status")}
        >
          {leadStatuses.map((s) => (
            <option key={s} value={s}>
              {leadStatusLabels[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="lead-notes">Your notes</Label>
        <Textarea
          id="lead-notes"
          rows={5}
          aria-describedby={["lead-notes-hint", errors.adminNotes && "lead-notes-error"].filter(Boolean).join(" ")}
          aria-invalid={errors.adminNotes ? true : undefined}
          {...register("adminNotes")}
        />
        <p id="lead-notes-hint" className="text-sm text-muted-foreground">
          Only admins see these.
        </p>
        {errors.adminNotes && (
          <p id="lead-notes-error" className="text-sm text-destructive">
            {errors.adminNotes.message}
          </p>
        )}
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
