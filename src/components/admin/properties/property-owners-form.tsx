"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, Trash2Icon } from "lucide-react";

import { fieldA11y, selectClass } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { savePropertyOwners } from "@/lib/properties/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import { percentToBps, propertyOwnersSchema, type PropertyOwnersInput } from "@/lib/validation/properties";

export type OwnerOption = { id: string; name: string };

/** Who owns the property and their shares, which must add up to 100%. */
export function PropertyOwnersForm({
  id,
  initialValues,
  ownerOptions,
}: {
  id: string;
  initialValues: PropertyOwnersInput;
  ownerOptions: OwnerOption[];
}) {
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
  } = useForm<PropertyOwnersInput, unknown, unknown>({ resolver: zodResolver(propertyOwnersSchema), defaultValues: initialValues });
  const { fields, append, remove } = useFieldArray({ control, name: "owners" });
  const owners = useWatch({ control, name: "owners" }) ?? [];
  const total = owners.reduce((sum, o) => sum + (percentToBps(o.sharePercent ?? "") ?? 0), 0);
  const chosen = new Set(owners.map((o) => o.ownerId));
  const nextOwner = ownerOptions.find((o) => !chosen.has(o.id));
  const listError = errors.owners?.message ?? errors.owners?.root?.message;

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      const values = getValues();
      const res = await savePropertyOwners(id, values);
      setResult(res);
      if (res.ok) reset(values);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  if (ownerOptions.length === 0) {
    return (
      <p className="text-muted-foreground">
        No owners yet.{" "}
        <Link href="/admin/owners/new" className="font-medium text-brand underline underline-offset-4">
          Add an owner
        </Link>{" "}
        first, then come back to link them.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      {fields.length === 0 && <p className="text-muted-foreground">No owners linked yet.</p>}
      <ul className="grid gap-3">
        {fields.map((field, index) => {
          const shareError = errors.owners?.[index]?.sharePercent?.message;
          return (
            <li key={field.id} className="flex flex-wrap items-end gap-3">
              <div className="grid min-w-52 flex-1 gap-2">
                <Label htmlFor={`${uid}-owner-${index}`}>Owner</Label>
                <select id={`${uid}-owner-${index}`} className={selectClass} {...register(`owners.${index}.ownerId`)}>
                  {ownerOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${uid}-share-${index}`}>Share</Label>
                <div className="flex items-center gap-2">
                  <Input
                    {...fieldA11y(`${uid}-share-${index}`, { error: shareError })}
                    inputMode="decimal"
                    className="w-24"
                    {...register(`owners.${index}.sharePercent`)}
                  />
                  <span aria-hidden="true">%</span>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => remove(index)}
                aria-label={`Remove ${ownerOptions.find((o) => o.id === owners[index]?.ownerId)?.name ?? "owner"}`}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
              {shareError && (
                <p id={`${uid}-share-${index}-error`} className="w-full text-sm text-destructive">
                  {shareError}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {fields.length > 0 && (
        <p className="text-sm" aria-live="polite">
          Total: <strong className="tabular-nums">{(total / 100).toLocaleString("en-NZ")}%</strong>
          {total !== 10000 && <span className="text-muted-foreground"> (must be 100%)</span>}
        </p>
      )}
      {listError && <p className="text-sm text-destructive">{listError}</p>}
      <div className="flex flex-wrap gap-3">
        {nextOwner && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              append({ ownerId: nextOwner.id, sharePercent: fields.length === 0 ? "100" : "" })
            }
          >
            <PlusIcon aria-hidden="true" /> Add an owner
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save owners"}
        </Button>
      </div>
      <FormStatus result={result} />
    </form>
  );
}
