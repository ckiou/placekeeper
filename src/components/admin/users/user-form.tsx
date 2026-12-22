"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addUser, saveUserDetails } from "@/lib/users/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { newUserSchema, type NewUserInput } from "@/lib/validation/users";

const emptyUser: NewUserInput = { fullName: "", email: "", phone: "" };

/** A team user's name and contact details. With no id it adds them and sends the invite. */
export function UserForm({ id, initialValues = emptyUser }: { id: string | null; initialValues?: NewUserInput }) {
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
  } = useForm<NewUserInput, unknown, unknown>({ resolver: zodResolver(newUserSchema), defaultValues: initialValues });
  const f = (name: keyof NewUserInput, hint = false) => fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });

  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const values = getValues();
        if (id === null) {
          const res = await addUser(values);
          setResult(res);
          if (res.ok && res.id) router.push(`/admin/users/${res.id}`);
          return;
        }
        const res = await saveUserDetails(id, values);
        setResult(res);
        if (res.ok) reset(values);
      }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-fullName`} label="Name" error={errors.fullName?.message}>
          <Input {...f("fullName")} autoComplete="off" {...register("fullName")} />
        </Field>
        <Field
          id={`${uid}-email`}
          label="Email"
          hint={id === null ? "Their invite goes here, and they log in with it." : "They log in with this email, so it can't be changed here."}
          error={errors.email?.message}
        >
          <Input {...f("email", true)} type="email" autoComplete="off" readOnly={id !== null} className={id !== null ? "bg-secondary" : undefined} {...register("email")} />
        </Field>
        <Field id={`${uid}-phone`} label="Phone (optional)" error={errors.phone?.message}>
          <Input {...f("phone")} type="tel" autoComplete="off" {...register("phone")} />
        </Field>
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : id === null ? "Add user and send invite" : "Save details"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
