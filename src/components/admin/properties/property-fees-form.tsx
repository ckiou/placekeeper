"use client";

import { useId, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatNZD } from "@/lib/format";
import { gstFromInclusive } from "@/lib/gst";
import { savePropertyFees } from "@/lib/properties/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { dollarsToCents, propertyFeesSchema, type PropertyFeesInput } from "@/lib/validation/properties";

/** Management fee (% of booking income) and the cleaning fee per stay. */
export function PropertyFeesForm({ id, initialValues }: { id: string; initialValues: PropertyFeesInput }) {
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    control,
    reset,
    formState: { errors },
  } = useForm<PropertyFeesInput, unknown, unknown>({ resolver: zodResolver(propertyFeesSchema), defaultValues: initialValues });
  const cleaning = useWatch({ control, name: "cleaningFee" });
  const cleaningCents = cleaning ? dollarsToCents(cleaning) : null;

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const values = getValues();
      const res = await savePropertyFees(id, values);
      setResult(res);
      if (res.ok) reset(values);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id={`${uid}-fee`}
          label="Management fee (% of booking income)"
          hint="[YOUR FEE]% placeholder until your fee is confirmed. Whether it's on gross or net income is settled with statements."
          error={errors.managementFeePercent?.message}
        >
          <div className="flex items-center gap-2">
            <Input
              {...fieldA11y(`${uid}-fee`, { hint: true, error: errors.managementFeePercent?.message })}
              inputMode="decimal"
              className="max-w-28"
              {...register("managementFeePercent")}
            />
            <span aria-hidden="true">%</span>
          </div>
        </Field>
        <Field
          id={`${uid}-cleaning`}
          label="Cleaning fee per stay (NZD, incl. GST)"
          hint={
            cleaningCents !== null
              ? `Includes ${formatNZD(gstFromInclusive(cleaningCents))} GST, stored separately.`
              : "Leave blank if there's no cleaning fee yet."
          }
          error={errors.cleaningFee?.message}
        >
          <div className="flex items-center gap-2">
            <span aria-hidden="true">$</span>
            <Input
              {...fieldA11y(`${uid}-cleaning`, { hint: true, error: errors.cleaningFee?.message })}
              inputMode="decimal"
              className="max-w-36"
              {...register("cleaningFee")}
            />
          </div>
        </Field>
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save fees"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
