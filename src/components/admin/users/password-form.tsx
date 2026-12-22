"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setOwnPassword } from "@/lib/auth/actions";
import type { FormResult } from "@/lib/validation/auth";
import { ownPasswordSchema, type OwnPasswordInput } from "@/lib/validation/users";

/** The signed-in admin's own password. `welcome`: just invited, so go to the dashboard after. */
export function PasswordForm({ email, welcome }: { email: string; welcome: boolean }) {
  const router = useRouter();
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OwnPasswordInput>({ resolver: zodResolver(ownPasswordSchema), defaultValues: { password: "", confirm: "" } });

  const onSubmit = handleSubmit(
    (values) =>
      startTransition(async () => {
        setResult(null);
        const res = await setOwnPassword(values);
        setResult(res);
        if (!res.ok) return;
        reset();
        if (welcome) router.push("/admin");
      }),
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {/* Lets password managers save the password against the right login. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field id={`${uid}-password`} label="New password" hint="At least 12 characters, with letters and a number." error={errors.password?.message}>
        <Input {...fieldA11y(`${uid}-password`, { hint: true, error: errors.password?.message })} type="password" autoComplete="new-password" {...register("password")} />
      </Field>
      <Field id={`${uid}-confirm`} label="Type it again" error={errors.confirm?.message}>
        <Input {...fieldA11y(`${uid}-confirm`, { error: errors.confirm?.message })} type="password" autoComplete="new-password" {...register("confirm")} />
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save password"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
