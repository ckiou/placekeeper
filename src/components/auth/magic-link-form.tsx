"use client";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendMagicLink } from "@/lib/auth/actions";
import { magicLinkSchema, type FormResult, type MagicLinkInput } from "@/lib/validation/auth";
import { FormStatus, linkErrorMessage } from "./form-status";

/** Owner login: email only. The Server Action validates again with the same schema. */
export function MagicLinkForm() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<FormResult | null>(() => linkErrorMessage(searchParams.get("error")));
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MagicLinkInput>({ resolver: zodResolver(magicLinkSchema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => setResult(await sendMagicLink(values)));
  });

  return (
    <form className="mt-6 grid gap-4" onSubmit={onSubmit} noValidate>
      <div className="grid gap-2">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "login-email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="login-email-error" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Send me a login link"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
