"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSiteSettings } from "@/lib/content/actions";
import { siteSettingsSchema, type SiteSettingsInput } from "@/lib/content/settings";
import type { FormResult } from "@/lib/validation/auth";

const fields: { name: keyof SiteSettingsInput; label: string; type?: string; multiline?: boolean; hint?: string }[] = [
  { name: "contactEmail", label: "Email", type: "email" },
  { name: "contactPhone", label: "Phone", type: "tel", hint: "As people should see it, for example 021 123 4567." },
  { name: "officeHours", label: "Hours", multiline: true },
  { name: "tagline", label: "Footer tagline" },
];

/** Contact details for the footer and the contact page. Saving publishes them. */
export function SettingsForm({ initialValues }: { initialValues: SiteSettingsInput }) {
  const router = useRouter();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SiteSettingsInput>({ resolver: zodResolver(siteSettingsSchema), defaultValues: initialValues });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setResult(null);
      const res = await saveSiteSettings(values);
      setResult(res);
      if (res.ok) {
        reset(values);
        router.refresh();
      }
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid max-w-xl gap-5 rounded-(--radius-panel) border bg-card p-5 sm:p-7">
      {fields.map((f) => {
        const id = `settings-${f.name}`;
        const message = errors[f.name]?.message;
        const describedBy = [f.hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(" ") || undefined;
        const props = { id, "aria-invalid": message ? true : undefined, "aria-describedby": describedBy, ...register(f.name) };
        return (
          <div key={f.name} className="grid gap-2">
            <Label htmlFor={id}>{f.label}</Label>
            {f.multiline ? <Textarea rows={2} {...props} /> : <Input type={f.type ?? "text"} {...props} />}
            {f.hint && (
              <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                {f.hint}
              </p>
            )}
            {message && (
              <p id={`${id}-error`} className="text-sm text-destructive">
                {message}
              </p>
            )}
          </div>
        );
      })}
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save and publish"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
