"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Field, fieldA11y, selectClass } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createBooking,
  saveBookingAmounts,
  saveImportedBooking,
  saveManualBooking,
  setBookingCancelled,
} from "@/lib/bookings/admin-actions";
import { formatNZD, formatSource } from "@/lib/format";
import { gstFromInclusive } from "@/lib/gst";
import type { FormResult } from "@/lib/validation/auth";
import {
  bookingAmountsSchema,
  daysBetween,
  importedBookingSchema,
  manualBookingSchema,
  manualSources,
  type BookingAmountsInput,
  type ImportedBookingInput,
  type ManualBookingInput,
} from "@/lib/validation/bookings";
import { dollarsToCents } from "@/lib/validation/properties";

export type PropertyOption = { id: string; name: string };

/** Guest and note fields shared by both booking forms. */
function GuestFields({
  uid,
  register,
  errors,
}: {
  uid: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- shared by two typed forms
  register: any;
  errors: Partial<Record<"guestFirstName" | "guests" | "notes", { message?: string }>>;
}) {
  const f = (name: "guestFirstName" | "guests" | "notes", hint = false) =>
    fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <Field id={`${uid}-guestFirstName`} label="Guest's first name (optional)" error={errors.guestFirstName?.message}>
          <Input {...f("guestFirstName")} autoComplete="off" {...register("guestFirstName")} />
        </Field>
        <Field id={`${uid}-guests`} label="Guests (optional)" error={errors.guests?.message}>
          <Input {...f("guests")} inputMode="numeric" {...register("guests")} />
        </Field>
      </div>
      <Field
        id={`${uid}-notes`}
        label="Note for the owner (optional)"
        hint="The owner sees this in their portal. Put private notes under Amounts."
        error={errors.notes?.message}
      >
        <Textarea {...f("notes", true)} rows={2} {...register("notes")} />
      </Field>
    </>
  );
}

/** A booking entered by hand. With no id it adds one. */
export function ManualBookingForm({
  id,
  initialValues,
  properties,
}: {
  id: string | null;
  initialValues: ManualBookingInput;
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
    control,
    reset,
    formState: { errors },
  } = useForm<ManualBookingInput, unknown, unknown>({ resolver: zodResolver(manualBookingSchema), defaultValues: initialValues });
  const [checkIn, checkOut] = useWatch({ control, name: ["checkIn", "checkOut"] });
  const nights = checkIn && checkOut && checkOut > checkIn ? daysBetween(checkIn, checkOut) : null;

  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const values = getValues();
        if (id === null) {
          const res = await createBooking(values);
          setResult(res);
          if (res.ok && res.id) router.push(`/admin/bookings/${res.id}`);
          return;
        }
        const res = await saveManualBooking(id, values);
        setResult(res);
        if (res.ok) reset(values);
      }),
    () => setResult(null),
  );

  const f = (name: keyof ManualBookingInput) => fieldA11y(`${uid}-${name}`, { error: errors[name]?.message });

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
        <Field id={`${uid}-source`} label="Booked through" error={errors.source?.message}>
          <select {...f("source")} className={selectClass} {...register("source")}>
            {manualSources.map((s) => (
              <option key={s} value={s}>
                {s === "manual" ? "Manual (phone, email, repeat guest)" : formatSource(s)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-checkIn`} label="Check-in" error={errors.checkIn?.message}>
          <Input {...f("checkIn")} type="date" {...register("checkIn")} />
        </Field>
        <Field
          id={`${uid}-checkOut`}
          label="Check-out"
          hint={nights ? `${nights} night${nights === 1 ? "" : "s"}` : undefined}
          error={errors.checkOut?.message}
        >
          <Input {...fieldA11y(`${uid}-checkOut`, { hint: !!nights, error: errors.checkOut?.message })} type="date" {...register("checkOut")} />
        </Field>
      </div>
      <GuestFields uid={uid} register={register} errors={errors} />
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : id === null ? "Add booking" : "Save booking"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

/** An imported booking: dates follow the booking site; name, guests and note can change. */
export function ImportedBookingForm({ id, initialValues }: { id: string; initialValues: ImportedBookingInput }) {
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<ImportedBookingInput, unknown, unknown>({ resolver: zodResolver(importedBookingSchema), defaultValues: initialValues });

  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const values = getValues();
        const res = await saveImportedBooking(id, values);
        setResult(res);
        if (res.ok) reset(values);
      }),
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <GuestFields uid={uid} register={register} errors={errors} />
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save booking"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

const amountFields = [
  { name: "gross", gst: "grossGst", label: "Total paid by the guest", hint: "Including GST, as shown by the booking site." },
  { name: "channelFee", gst: "channelFeeGst", label: "Channel fee", hint: "The booking site's fee, including GST. 0 if none." },
  { name: "cleaningFee", gst: "cleaningFeeGst", label: "Cleaning fee", hint: "Including GST. Starts at the property's fee." },
] as const;

/** A booking's amounts. GST is worked out from each amount unless a figure is typed in. */
export function BookingAmountsForm({ id, initialValues }: { id: string; initialValues: BookingAmountsInput }) {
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
  } = useForm<BookingAmountsInput, unknown, unknown>({ resolver: zodResolver(bookingAmountsSchema), defaultValues: initialValues });
  const watched = useWatch({ control });

  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const values = getValues();
        const res = await saveBookingAmounts(id, values);
        setResult(res);
        if (res.ok) reset(values);
      }),
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      {amountFields.map((field) => {
        const cents = dollarsToCents(watched[field.name] ?? "");
        const typedGst = (watched[field.gst] ?? "").trim();
        const autoGst = cents === null ? null : gstFromInclusive(cents);
        const fieldId = `${uid}-${field.name}`;
        const gstId = `${uid}-${field.gst}`;
        return (
          <fieldset key={field.name} className="grid gap-3 sm:grid-cols-[1fr_12rem] sm:items-start">
            <legend className="sr-only">{field.label}</legend>
            <Field id={fieldId} label={`${field.label} (NZD)`} hint={field.hint} error={errors[field.name]?.message}>
              <Input
                {...fieldA11y(fieldId, { hint: true, error: errors[field.name]?.message })}
                inputMode="decimal"
                {...register(field.name)}
              />
            </Field>
            <Field
              id={gstId}
              label="GST part"
              hint={
                typedGst === "" && autoGst !== null ? `Worked out: ${formatNZD(autoGst)}` : typedGst ? "As typed" : "Worked out on save"
              }
              error={errors[field.gst]?.message}
            >
              <Input
                {...fieldA11y(gstId, { hint: true, error: errors[field.gst]?.message })}
                inputMode="decimal"
                placeholder={autoGst === null ? "" : (autoGst / 100).toFixed(2)}
                {...register(field.gst)}
              />
            </Field>
          </fieldset>
        );
      })}
      <Field
        id={`${uid}-adminNotes`}
        label="Private notes (optional)"
        hint="Only admins see these."
        error={errors.adminNotes?.message}
      >
        <Textarea {...fieldA11y(`${uid}-adminNotes`, { hint: true, error: errors.adminNotes?.message })} rows={2} {...register("adminNotes")} />
      </Field>
      <p className="text-sm text-muted-foreground">
        Leave a GST part blank to work it out at 15% of the GST-inclusive amount, or type the figure from the booking
        site&apos;s report. The GST treatment is to be confirmed by your accountant before statements go out.
      </p>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save amounts"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

export function BookingStatusButton({ id, cancelled }: { id: string; cancelled: boolean }) {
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
          if (cancelled || window.confirm("Cancel this booking? It will be hidden from the calendars.")) {
            startTransition(async () => setResult(await setBookingCancelled(id, !cancelled)));
          }
        }}
      >
        {pending ? "Saving…" : cancelled ? "Restore booking" : "Cancel booking"}
      </Button>
      <FormStatus result={result} />
    </div>
  );
}
