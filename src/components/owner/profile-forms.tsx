"use client";

import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockIcon } from "lucide-react";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveMyDetails, saveMyPayout } from "@/lib/owners/portal-actions";
import type { MaskedPayout } from "@/lib/owners/portal-data";
import type { FormResult } from "@/lib/validation/auth";
import {
  ownerSelfDetailsSchema,
  ownerSelfPayoutSchema,
  type OwnerSelfDetailsInput,
  type OwnerSelfPayoutInput,
} from "@/lib/validation/owners";

export function MyDetailsForm({ initialValues }: { initialValues: OwnerSelfDetailsInput }) {
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<OwnerSelfDetailsInput, unknown, unknown>({ resolver: zodResolver(ownerSelfDetailsSchema), defaultValues: initialValues });

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const values = getValues();
      const res = await saveMyDetails(values);
      setResult(res);
      if (res.ok) reset(values);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <Field id={`${uid}-name`} label="Your name" error={errors.fullName?.message}>
        <Input {...fieldA11y(`${uid}-name`, { error: errors.fullName?.message })} autoComplete="name" {...register("fullName")} />
      </Field>
      <Field id={`${uid}-phone`} label="Phone (optional)" error={errors.phone?.message}>
        <Input {...fieldA11y(`${uid}-phone`, { error: errors.phone?.message })} type="tel" autoComplete="tel" {...register("phone")} />
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

const emptyPayout: OwnerSelfPayoutInput = { bankAccount: "", irdNumber: "" };

/** Owners enter new values; saved ones are only ever shown masked. */
export function MyPayoutForm({ masked: initialMasked }: { masked: MaskedPayout }) {
  const uid = useId();
  const [masked, setMasked] = useState(initialMasked);
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<OwnerSelfPayoutInput, unknown, unknown>({ resolver: zodResolver(ownerSelfPayoutSchema), defaultValues: emptyPayout });

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const res = await saveMyPayout(getValues());
      setResult(res);
      if (res.ok) {
        reset(emptyPayout);
        if (res.masked) setMasked(res.masked);
      }
    }),
  );

  const savedHint = (value: string | null, what: string) =>
    value ? `Saved: ${value}. Enter a new ${what} to replace it, or leave blank.` : `Not given yet.`;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5" autoComplete="off">
      <Field
        id={`${uid}-bank`}
        label="Bank account for payouts"
        hint={<>Format 12-3456-7890123-001. {savedHint(masked.bankAccount, "account")}</>}
        error={errors.bankAccount?.message}
      >
        <Input {...fieldA11y(`${uid}-bank`, { hint: true, error: errors.bankAccount?.message })} inputMode="numeric" {...register("bankAccount")} />
      </Field>
      <Field
        id={`${uid}-ird`}
        label="IRD number"
        hint={savedHint(masked.irdNumber, "number")}
        error={errors.irdNumber?.message}
      >
        <Input {...fieldA11y(`${uid}-ird`, { hint: true, error: errors.irdNumber?.message })} inputMode="numeric" {...register("irdNumber")} />
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        <LockIcon aria-hidden="true" /> {pending ? "Saving…" : "Save securely"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Encrypted when saved. Only the last four digits are ever shown here, and only PlaceKeeper staff can see the full numbers.
      </p>
      <FormStatus result={result} />
    </form>
  );
}
