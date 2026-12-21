"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Field, fieldA11y, selectClass } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createBlock, deleteBlock, saveBlock } from "@/lib/bookings/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { blockReasonLabels, blockReasons, blockSchema, type BlockInput } from "@/lib/validation/bookings";

import type { PropertyOption } from "./booking-forms";

/** Dates a property can't be booked: an owner stay, maintenance or other. With no id it adds one. */
export function BlockForm({
  id,
  initialValues,
  properties,
}: {
  id: string | null;
  initialValues: BlockInput;
  properties: PropertyOption[];
}) {
  const router = useRouter();
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<BlockInput, unknown, unknown>({ resolver: zodResolver(blockSchema), defaultValues: initialValues });

  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const values = getValues();
        if (id === null) {
          const res = await createBlock(values);
          setResult(res);
          if (res.ok) router.push(`/admin/bookings?view=calendar&start=${values.startsOn}`);
          return;
        }
        const res = await saveBlock(id, values);
        setResult(res);
        if (res.ok) reset(values);
      }),
    () => setResult(null),
  );

  const f = (name: keyof BlockInput, hint = false) => fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-propertyId`} label="Property" error={errors.propertyId?.message}>
          <select {...f("propertyId")} className={selectClass} {...register("propertyId")}>
            <option value="">Choose a property</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${uid}-reason`} label="Reason" error={errors.reason?.message}>
          <select {...f("reason")} className={selectClass} {...register("reason")}>
            {blockReasons.map((r) => (
              <option key={r} value={r}>
                {blockReasonLabels[r]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-startsOn`} label="First day" error={errors.startsOn?.message}>
          <Input {...f("startsOn")} type="date" {...register("startsOn")} />
        </Field>
        <Field
          id={`${uid}-endsOn`}
          label="Available again on"
          hint="The day guests can check in again (like a check-out day)."
          error={errors.endsOn?.message}
        >
          <Input {...f("endsOn", true)} type="date" {...register("endsOn")} />
        </Field>
      </div>
      <Field id={`${uid}-note`} label="Note (optional)" hint="The owner sees this in their portal." error={errors.note?.message}>
        <Textarea {...f("note", true)} rows={2} {...register("note")} />
      </Field>
      <p className="text-sm text-muted-foreground">
        Remember to block the same dates on Airbnb and Bookabach too: PlaceKeeper reads their calendars but doesn&apos;t
        change them.
      </p>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : id === null ? "Add block" : "Save block"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

export function DeleteBlockButton({ id }: { id: string }) {
  const router = useRouter();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid gap-3">
      <Button
        type="button"
        variant="outline"
        className="w-fit"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Delete this block? The dates become available in PlaceKeeper's calendar.")) return;
          startTransition(async () => {
            const res = await deleteBlock(id);
            setResult(res);
            if (res.ok) router.push("/admin/bookings");
          });
        }}
      >
        {pending ? "Deleting…" : "Delete block"}
      </Button>
      <FormStatus result={result} />
    </div>
  );
}
