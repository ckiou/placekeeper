"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { checkboxClass, Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createOwner, saveOwnerDetails } from "@/lib/owners/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { ownerDetailsSchema, type OwnerDetailsInput } from "@/lib/validation/owners";

export const emptyOwnerDetails: OwnerDetailsInput = { displayName: "", legalName: "", email: "", phone: "", gstRegistered: false };

/** Name, contact details and GST status. With no id it adds an owner. */
export function OwnerDetailsForm({
  id,
  initialValues,
  emailLocked = false,
}: {
  id: string | null;
  initialValues: OwnerDetailsInput;
  /** True once the owner has a portal login. */
  emailLocked?: boolean;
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
  } = useForm<OwnerDetailsInput, unknown, unknown>({ resolver: zodResolver(ownerDetailsSchema), defaultValues: initialValues });
  const f = (name: keyof OwnerDetailsInput, hint = false) => fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const values = getValues();
      if (id === null) {
        const res = await createOwner(values);
        setResult(res);
        if (res.ok && res.id) router.push(`/admin/owners/${res.id}`);
        return;
      }
      const res = await saveOwnerDetails(id, values);
      setResult(res);
      if (res.ok) reset(values);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-displayName`} label="Name" hint="As shown in the portal, e.g. Tom and Priya Lee." error={errors.displayName?.message}>
          <Input {...f("displayName", true)} autoComplete="off" {...register("displayName")} />
        </Field>
        <Field id={`${uid}-legalName`} label="Legal name (optional)" hint="For statements, e.g. a company or trust." error={errors.legalName?.message}>
          <Input {...f("legalName", true)} autoComplete="off" {...register("legalName")} />
        </Field>
        <Field
          id={`${uid}-email`}
          label="Email"
          hint={emailLocked ? "Their portal login uses this email, so it can't be changed here." : "Their portal invite and login go to this email."}
          error={errors.email?.message}
        >
          <Input {...f("email", true)} type="email" autoComplete="off" readOnly={emailLocked} className={emailLocked ? "bg-secondary" : undefined} {...register("email")} />
        </Field>
        <Field id={`${uid}-phone`} label="Phone (optional)" error={errors.phone?.message}>
          <Input {...f("phone")} type="tel" autoComplete="off" {...register("phone")} />
        </Field>
      </div>
      <div className="flex items-center gap-2.5">
        <input id={`${uid}-gst`} type="checkbox" className={checkboxClass} {...register("gstRegistered")} />
        <Label htmlFor={`${uid}-gst`}>Registered for GST</Label>
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : id === null ? "Add owner" : "Save details"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
