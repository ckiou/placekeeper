"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { appraisalUses } from "@/content/site";
import { submitAppraisal } from "@/lib/leads/actions";
import { cn } from "@/lib/utils";
import {
  appraisalRegionOptions,
  appraisalSchema,
  bedroomOptions,
  type AppraisalInput,
} from "@/lib/validation/appraisal";

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm";

function Field({
  id,
  label,
  optional,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function AppraisalForm() {
  const searchParams = useSearchParams();
  const presetUse = appraisalUses.find((u) => u.value === searchParams.get("use"))?.value ?? "";
  // Values carried over from the home page's quick estimate card.
  const presetAddress = (searchParams.get("address") ?? "").slice(0, 200);
  const presetBedrooms =
    bedroomOptions.find((b) => b === searchParams.get("bedrooms")) ?? ("" as AppraisalInput["bedrooms"]);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AppraisalInput>({
    resolver: zodResolver(appraisalSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: presetAddress,
      region: "",
      bedrooms: presetBedrooms,
      currentUse: presetUse,
      message: "",
      website: "",
    },
  });

  // Saves the lead and emails the admin (src/lib/leads/actions.ts). The server checks
  // everything again, so its field errors are shown next to the fields too.
  const onSubmit = async (data: AppraisalInput) => {
    setFormError(null);
    let result: Awaited<ReturnType<typeof submitAppraisal>>;
    try {
      result = await submitAppraisal(data);
    } catch {
      setFormError("Sorry, that didn't send. Please check your connection and try again.");
      return;
    }
    if (result.ok) {
      setSubmittedName(result.firstName);
      return;
    }
    for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
      setError(name as keyof AppraisalInput, { message }, { shouldFocus: true });
    }
    setFormError(result.message);
  };

  const describedBy = (name: keyof AppraisalInput) =>
    errors[name] ? `${name}-error` : undefined;

  if (submittedName) {
    return (
      <div
        // Move focus to the thank-you message so keyboard and screen-reader users land on it.
        ref={(el) => el?.focus()}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className="rounded-(--radius-panel) bg-surface p-8 text-center outline-none sm:p-12"
      >
        <CircleCheckIcon aria-hidden="true" className="mx-auto size-10 text-brand" />
        <h2 className="mt-4 text-3xl font-medium tracking-tight">Thanks, {submittedName}!</h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          We&apos;ve got your details. Someone from our local team will be in touch within two
          working days to arrange your free appraisal.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild variant="outline">
            <Link href="/properties">See our properties</Link>
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              reset();
              setSubmittedName(null);
              setFormError(null);
            }}
          >
            Send another enquiry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative grid gap-6" aria-label="Rental appraisal request">
      <fieldset className="grid gap-6">
        <legend className="mb-2 text-xl font-medium tracking-tight">About you</legend>
        <Field id="name" label="Your name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describedBy("name")} {...register("name")} />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="email" label="Email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email")} {...register("email")} />
          </Field>
          <Field id="phone" label="Phone" optional error={errors.phone?.message}>
            <Input id="phone" type="tel" autoComplete="tel" inputMode="tel" aria-invalid={!!errors.phone} aria-describedby={describedBy("phone")} {...register("phone")} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="grid gap-6">
        <legend className="mb-2 text-xl font-medium tracking-tight">About the property</legend>
        <Field id="address" label="Property address" error={errors.address?.message}>
          <Input id="address" autoComplete="street-address" placeholder="e.g. 12 Lakeview Drive, Acacia Bay" aria-invalid={!!errors.address} aria-describedby={describedBy("address")} {...register("address")} />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="region" label="Region" error={errors.region?.message}>
            <select id="region" className={selectClass} aria-invalid={!!errors.region} aria-describedby={describedBy("region")} {...register("region")}>
              <option value="">Choose a region</option>
              {appraisalRegionOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <Field id="bedrooms" label="Bedrooms" error={errors.bedrooms?.message}>
            <select id="bedrooms" className={selectClass} aria-invalid={!!errors.bedrooms} aria-describedby={describedBy("bedrooms")} {...register("bedrooms")}>
              <option value="">Choose</option>
              {bedroomOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field id="currentUse" label="How is it used now?" error={errors.currentUse?.message}>
          <select id="currentUse" className={selectClass} aria-invalid={!!errors.currentUse} aria-describedby={describedBy("currentUse")} {...register("currentUse")}>
            <option value="">Choose one</option>
            {appraisalUses.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="message" label="Anything else we should know?" optional error={errors.message?.message}>
          <Textarea id="message" rows={4} placeholder="e.g. We use it over Christmas and want to rent it the rest of the year." aria-invalid={!!errors.message} aria-describedby={describedBy("message")} {...register("message")} />
        </Field>
      </fieldset>

      {/* Honeypot: hidden from people and screen readers, so only bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      {formError && (
        <p role="alert" className="rounded-(--radius-panel) border-2 border-destructive p-4 text-sm font-medium text-destructive">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={isSubmitting} className={cn(isSubmitting && "opacity-80")}>
          {isSubmitting ? "Sending…" : "Request my free appraisal"}
        </Button>
        <p className="text-sm text-muted-foreground">
          We&apos;ll only use your details to contact you about this appraisal. See our{" "}
          <Link href="/privacy" className="font-medium text-brand underline underline-offset-4">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
