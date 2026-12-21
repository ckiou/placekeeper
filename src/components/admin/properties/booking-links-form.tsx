"use client";

import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { checkboxClass, Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveBookingLinks } from "@/lib/properties/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { bookingLinksSchema, listingChannelInfo, listingChannels, type BookingLinksInput } from "@/lib/validation/properties";

/** The public listing pages guests book on. */
export function BookingLinksForm({ id, initialValues }: { id: string; initialValues: BookingLinksInput }) {
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<BookingLinksInput, unknown, unknown>({ resolver: zodResolver(bookingLinksSchema), defaultValues: initialValues });

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const values = getValues();
      const res = await saveBookingLinks(id, values);
      setResult(res);
      if (res.ok) reset(values);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {listingChannels.map((channel) => {
        const info = listingChannelInfo[channel];
        const error = errors[channel]?.url?.message;
        const fieldId = `${uid}-${channel}`;
        return (
          <div key={channel} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field id={fieldId} label={`${info.label} listing`} hint={`e.g. ${info.example}`} error={error}>
              <Input {...fieldA11y(fieldId, { hint: true, error })} type="url" inputMode="url" {...register(`${channel}.url`)} />
            </Field>
            <div className="flex h-11 items-center gap-2.5 sm:mb-7">
              <input id={`${fieldId}-active`} type="checkbox" className={checkboxClass} {...register(`${channel}.active`)} />
              <Label htmlFor={`${fieldId}-active`}>Show the link</Label>
            </div>
          </div>
        );
      })}
      <p className="text-sm text-muted-foreground">
        These are the public pages guests book on. The private calendar links for importing stays go under Calendar imports.
      </p>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save booking links"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
