"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlertIcon } from "lucide-react";
import type { z } from "zod";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { discardSectionDraft, publishSection, saveSectionDraft } from "@/lib/content/actions";
import { getSectionDef, hasPlaceholder } from "@/lib/content/sections";
import type { FormResult } from "@/lib/validation/auth";
import { FieldInput } from "./fields";

import type { SectionStatus } from "@/lib/content/admin-data";
export type { SectionStatus };

const statusText: Record<SectionStatus, string> = {
  original: "Original text",
  published: "Published",
  draft: "Draft changes not published",
};

export function StatusBadge({ status }: { status: SectionStatus }) {
  return (
    <span
      className={
        status === "draft"
          ? "inline-flex rounded-full border-2 border-foreground bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground"
          : "inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground"
      }
    >
      {statusText[status]}
    </span>
  );
}

/** Edits one section of a page. The fields and rules come from src/lib/content/sections.ts. */
export function SectionForm({
  page,
  sectionKey,
  initialValues,
  status,
}: {
  page: string;
  sectionKey: string;
  initialValues: Record<string, unknown>;
  status: SectionStatus;
}) {
  const def = getSectionDef(page, sectionKey)!;
  const router = useRouter();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<Record<string, unknown>>({
    // The schema differs per section, so the form works with plain records.
    resolver: zodResolver(def.schema as z.ZodType<Record<string, unknown>, Record<string, unknown>>),
    defaultValues: initialValues,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const values = useWatch({ control: form.control });
  const placeholder = hasPlaceholder(values);
  const idPrefix = `${page}-${sectionKey}`;

  const run = (action: (values: Record<string, unknown>) => Promise<FormResult>) =>
    form.handleSubmit(
      (valid) =>
        startTransition(async () => {
          setResult(null);
          const res = await action(valid);
          setResult(res);
          if (res.ok) {
            form.reset(valid);
            router.refresh();
          }
        }),
      () => setResult({ ok: false, message: "Some fields need fixing first." }),
    );

  const discard = () =>
    startTransition(async () => {
      setResult(null);
      const res = await discardSectionDraft(page, sectionKey);
      setResult(res);
      if (res.ok) {
        if (res.values) form.reset(res.values);
        router.refresh();
      }
    });

  return (
    <section aria-labelledby={`${idPrefix}-heading`} className="rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`${idPrefix}-heading`} className="text-xl font-semibold tracking-tight">
            {def.label}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{def.description}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <FormProvider {...form}>
        <form className="mt-6 grid gap-5" onSubmit={run((v) => saveSectionDraft(page, sectionKey, v))} noValidate>
          {def.fields.map((field) => (
            <FieldInput key={field.name} field={field} path={field.name} idPrefix={idPrefix} />
          ))}

          {placeholder && (
            <p className="flex gap-2 rounded-lg bg-secondary p-3 text-sm">
              <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              This section still has a placeholder in square brackets, like [YOUR FEE]. Replace it once it&apos;s
              confirmed.
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="outline" disabled={pending}>
              Save draft
            </Button>
            <Button
              type="button"
              disabled={pending}
              onClick={run((v) => publishSection(page, sectionKey, v))}
            >
              Publish
            </Button>
            {status === "draft" && (
              <Button type="button" variant="ghost" disabled={pending} onClick={discard}>
                Discard unpublished changes
              </Button>
            )}
          </div>
          <FormStatus result={result} />
        </form>
      </FormProvider>
    </section>
  );
}
