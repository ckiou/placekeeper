"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { checkboxClass, Field, fieldA11y, selectClass } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { FormResult } from "@/lib/validation/auth";
import {
  adjustmentSchema,
  statementSettingsSchema,
  voidSchema,
  type AdjustmentInput,
  type StatementSettingsInput,
  type VoidInput,
} from "@/lib/validation/statements";

/**
 * Admin controls for statements. Each takes a Server Action from the page (already bound to
 * its statement), so this file never imports server code.
 */

type Action = () => Promise<FormResult>;

/** A button that runs one action and shows its result. */
export function ActionButton({
  action,
  label,
  pendingLabel,
  confirm,
  redirectTo,
  variant = "default",
}: {
  action: Action;
  label: string;
  pendingLabel: string;
  confirm?: string;
  redirectTo?: string;
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid gap-3">
      <Button
        type="button"
        variant={variant}
        className="w-fit"
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          startTransition(async () => {
            setResult(null);
            const res = await action();
            setResult(res);
            if (res.ok && redirectTo) router.push(redirectTo);
          });
        }}
      >
        {pending ? pendingLabel : label}
      </Button>
      <FormStatus result={result} />
    </div>
  );
}

/** A small text button under an adjustment line. */
export function RemoveLineButton({ action }: { action: Action }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <p className="text-sm">
      <button
        type="button"
        disabled={pending}
        className="font-medium text-brand underline underline-offset-4 disabled:opacity-60"
        onClick={() =>
          startTransition(async () => {
            const res = await action();
            setMessage(res.ok ? null : res.message);
          })
        }
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      {message && (
        <span role="alert" className="ml-2 text-destructive">
          {message}
        </span>
      )}
    </p>
  );
}

export function AdjustmentForm({
  action,
  properties,
}: {
  action: (values: AdjustmentInput) => Promise<FormResult>;
  properties: { id: string; name: string }[];
}) {
  const uid = useId();
  const blank: AdjustmentInput = { propertyId: properties.length === 1 ? properties[0].id : "", direction: "charge", description: "", amount: "", gst: "" };
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<AdjustmentInput, unknown, unknown>({ resolver: zodResolver(adjustmentSchema), defaultValues: blank });

  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const res = await action(getValues());
        setResult(res);
        if (res.ok) reset(blank);
      }),
    () => setResult(null),
  );
  const f = (name: keyof AdjustmentInput, hint = false) => fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });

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
        <Field id={`${uid}-direction`} label="Type" error={errors.direction?.message}>
          <select {...f("direction")} className={selectClass} {...register("direction")}>
            <option value="charge">Charge (deducted from the owner)</option>
            <option value="credit">Credit (paid to the owner)</option>
          </select>
        </Field>
      </div>
      <Field id={`${uid}-description`} label="Description" hint="The owner sees this." error={errors.description?.message}>
        <Input {...f("description", true)} {...register("description")} placeholder="Plumber, leaking tap" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-amount`} label="Amount including GST ($)" error={errors.amount?.message}>
          <Input {...f("amount")} inputMode="decimal" {...register("amount")} />
        </Field>
        <Field
          id={`${uid}-gst`}
          label="GST in it ($, optional)"
          hint="Leave blank to work it out at the GST rate. Enter 0 if there's no GST."
          error={errors.gst?.message}
        >
          <Input {...f("gst", true)} inputMode="decimal" {...register("gst")} />
        </Field>
      </div>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Adding…" : "Add adjustment"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

export function VoidForm({ action }: { action: (values: VoidInput) => Promise<FormResult> }) {
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<VoidInput, unknown, unknown>({ resolver: zodResolver(voidSchema), defaultValues: { reason: "" } });
  const onSubmit = handleSubmit(
    () => {
      if (!window.confirm("Void this statement? The owner will see it marked as replaced. This can't be undone.")) return;
      startTransition(async () => {
        setResult(null);
        setResult(await action(getValues()));
      });
    },
    () => setResult(null),
  );
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <Field id={`${uid}-reason`} label="Reason" hint="Shown to the owner on the voided statement." error={errors.reason?.message}>
        <Textarea {...fieldA11y(`${uid}-reason`, { hint: true, error: errors.reason?.message })} rows={2} {...register("reason")} />
      </Field>
      <Button type="submit" variant="outline" className="w-fit" disabled={pending}>
        {pending ? "Voiding…" : "Void statement"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}

export function StatementSettingsForm({
  action,
  initialValues,
}: {
  action: (values: StatementSettingsInput) => Promise<FormResult>;
  initialValues: StatementSettingsInput;
}) {
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<StatementSettingsInput, unknown, unknown>({ resolver: zodResolver(statementSettingsSchema), defaultValues: initialValues });
  const onSubmit = handleSubmit(
    () =>
      startTransition(async () => {
        setResult(null);
        const values = getValues();
        const res = await action(values);
        setResult(res);
        if (res.ok) reset(values);
      }),
    () => setResult(null),
  );
  const f = (name: keyof StatementSettingsInput, hint = false) => fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="flex items-center gap-3">
        <input type="checkbox" {...f("businessGstRegistered")} className={checkboxClass} {...register("businessGstRegistered")} />
        <label htmlFor={`${uid}-businessGstRegistered`} className="font-medium">
          PlaceKeeper is GST-registered
        </label>
      </div>
      <p className="-mt-3 text-sm text-muted-foreground">
        When ticked, GST is added to the management fee and your GST number prints on statements.
      </p>
      <Field id={`${uid}-businessGstNumber`} label="GST number" error={errors.businessGstNumber?.message}>
        <Input {...f("businessGstNumber")} inputMode="numeric" className="max-w-xs" {...register("businessGstNumber")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-gstRate`} label="GST rate (%)" error={errors.gstRate?.message}>
          <Input {...f("gstRate")} inputMode="decimal" {...register("gstRate")} />
        </Field>
        <Field
          id={`${uid}-flatRateCredit`}
          label="Flat-rate credit (%)"
          hint="Paid to owners who aren't GST-registered."
          error={errors.flatRateCredit?.message}
        >
          <Input {...f("flatRateCredit", true)} inputMode="decimal" {...register("flatRateCredit")} />
        </Field>
      </div>
      <Field
        id={`${uid}-footer`}
        label="Statement footer (optional)"
        hint="Printed on every statement, e.g. when payouts are made."
        error={errors.footer?.message}
      >
        <Textarea {...f("footer", true)} rows={2} {...register("footer")} />
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
