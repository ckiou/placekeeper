"use client";

import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, LockIcon } from "lucide-react";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { revealPropertyAccess, savePropertyAccess } from "@/lib/properties/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { propertyAccessSchema, type PropertyAccessInput } from "@/lib/validation/properties";

const labels = { doorCode: "Door or lockbox code", wifiPassword: "Wi-Fi password", notes: "Access notes" } as const;

/**
 * Door code, Wi-Fi password and notes. They stay hidden (and are never sent to the
 * browser) until the admin chooses "Show"; they're encrypted before saving.
 */
export function AccessForm({ id, saved }: { id: string; saved: Record<keyof PropertyAccessInput, boolean> }) {
  const uid = useId();
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<PropertyAccessInput, unknown, unknown>({
    resolver: zodResolver(propertyAccessSchema),
    defaultValues: { doorCode: "", wifiPassword: "", notes: "" },
  });

  const reveal = () =>
    startTransition(async () => {
      setResult(null);
      const res = await revealPropertyAccess(id);
      if (!res.ok || !res.values) {
        setResult(res);
        return;
      }
      reset(res.values);
      setRevealed(true);
    });

  const hide = () => {
    reset({ doorCode: "", wifiPassword: "", notes: "" });
    setRevealed(false);
    setResult(null);
  };

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const values = getValues();
      const res = await savePropertyAccess(id, values);
      setResult(res);
      if (res.ok) {
        hide();
        setResult(res);
      }
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  if (!revealed) {
    return (
      <div className="grid gap-4">
        <dl className="grid gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-6">
          {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <div key={key} className="contents">
              <dt className="font-semibold">{labels[key]}</dt>
              <dd className="text-muted-foreground">{saved[key] ? "•••• saved" : "Not set"}</dd>
            </div>
          ))}
        </dl>
        <Button type="button" variant="outline" className="w-fit" onClick={reveal} disabled={pending}>
          <EyeIcon aria-hidden="true" /> {pending ? "Opening…" : "Show and edit"}
        </Button>
        <FormStatus result={result} />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5" autoComplete="off">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-door`} label={labels.doorCode} error={errors.doorCode?.message}>
          <Input {...fieldA11y(`${uid}-door`, { error: errors.doorCode?.message })} autoComplete="off" {...register("doorCode")} />
        </Field>
        <Field id={`${uid}-wifi`} label={labels.wifiPassword} error={errors.wifiPassword?.message}>
          <Input {...fieldA11y(`${uid}-wifi`, { error: errors.wifiPassword?.message })} autoComplete="off" {...register("wifiPassword")} />
        </Field>
      </div>
      <Field id={`${uid}-notes`} label={labels.notes} hint="Key safe location, alarm, parking." error={errors.notes?.message}>
        <Textarea {...fieldA11y(`${uid}-notes`, { hint: true, error: errors.notes?.message })} rows={4} {...register("notes")} />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          <LockIcon aria-hidden="true" /> {pending ? "Saving…" : "Save and hide"}
        </Button>
        <Button type="button" variant="outline" onClick={hide}>
          Hide without saving
        </Button>
      </div>
      <FormStatus result={result} />
    </form>
  );
}
