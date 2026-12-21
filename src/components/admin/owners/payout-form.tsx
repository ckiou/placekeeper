"use client";

import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, LockIcon } from "lucide-react";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { revealOwnerPayout, saveOwnerPayout } from "@/lib/owners/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { ownerPayoutSchema, type OwnerPayoutInput } from "@/lib/validation/owners";

const empty: OwnerPayoutInput = { bankAccount: "", irdNumber: "", gstNumber: "" };

/**
 * Bank account, IRD and GST numbers. Shown masked (•••• 1234) until the admin chooses
 * "Show"; only then are they decrypted and sent to this browser.
 */
export function PayoutForm({
  id,
  masked,
  gstRegistered,
}: {
  id: string;
  masked: { bankAccount: string | null; irdNumber: string | null; gstNumber: string | null };
  gstRegistered: boolean;
}) {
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
  } = useForm<OwnerPayoutInput, unknown, unknown>({ resolver: zodResolver(ownerPayoutSchema), defaultValues: empty });

  const reveal = () =>
    startTransition(async () => {
      setResult(null);
      const res = await revealOwnerPayout(id);
      if (!res.ok || !res.values) return setResult(res);
      reset(res.values);
      setRevealed(true);
    });

  const hide = () => {
    reset(empty);
    setRevealed(false);
  };

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const res = await saveOwnerPayout(id, getValues());
      if (res.ok) hide();
      setResult(res);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  if (!revealed) {
    const rows: [string, string | null][] = [
      ["Bank account", masked.bankAccount],
      ["IRD number", masked.irdNumber],
      ...(gstRegistered || masked.gstNumber ? [["GST number", masked.gstNumber] as [string, string | null]] : []),
    ];
    return (
      <div className="grid gap-4">
        <dl className="grid gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-6">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-semibold">{label}</dt>
              <dd className={value ? "tabular-nums" : "text-muted-foreground"}>{value ?? "Not given yet"}</dd>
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
      <div className="grid gap-5 sm:grid-cols-3">
        <Field id={`${uid}-bank`} label="Bank account" hint="12-3456-7890123-001" error={errors.bankAccount?.message}>
          <Input {...fieldA11y(`${uid}-bank`, { hint: true, error: errors.bankAccount?.message })} inputMode="numeric" {...register("bankAccount")} />
        </Field>
        <Field id={`${uid}-ird`} label="IRD number" error={errors.irdNumber?.message}>
          <Input {...fieldA11y(`${uid}-ird`, { error: errors.irdNumber?.message })} inputMode="numeric" {...register("irdNumber")} />
        </Field>
        <Field id={`${uid}-gst`} label="GST number" hint={gstRegistered ? undefined : "Only if they're registered."} error={errors.gstNumber?.message}>
          <Input {...fieldA11y(`${uid}-gst`, { hint: !gstRegistered, error: errors.gstNumber?.message })} inputMode="numeric" {...register("gstNumber")} />
        </Field>
      </div>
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
