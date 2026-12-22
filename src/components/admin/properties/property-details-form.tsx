"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { checkboxClass, Field, fieldA11y, selectClass } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { slugify, slugifyTyping } from "@/lib/content/posts";
import { createProperty, savePropertyDetails } from "@/lib/properties/admin-actions";
import type { FormResult } from "@/lib/validation/auth";
import {
  MAX_HIGHLIGHTS,
  propertyDetailsSchema,
  propertyRegions,
  type PropertyDetails,
  type PropertyDetailsInput,
} from "@/lib/validation/properties";

export const emptyPropertyDetails: PropertyDetailsInput = {
  name: "",
  slug: "",
  addressLine: "",
  suburb: "",
  town: "",
  region: "Taupō",
  bedrooms: "",
  bathrooms: "",
  sleeps: "",
  summary: "",
  highlights: "",
  showOnWebsite: false,
  featured: false,
};

/** Name, address, size, description and website settings. With no id it adds a property. */
export function PropertyDetailsForm({ id, initialValues }: { id: string | null; initialValues: PropertyDetailsInput }) {
  const router = useRouter();
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(id !== null);
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    reset,
    formState: { errors },
  } = useForm<PropertyDetailsInput, unknown, PropertyDetails>({
    resolver: zodResolver(propertyDetailsSchema),
    defaultValues: initialValues,
  });
  const slug = useWatch({ control, name: "slug" });
  const showOnWebsite = useWatch({ control, name: "showOnWebsite" });

  const f = (name: keyof PropertyDetailsInput, hint = false) => fieldA11y(`${uid}-${name}`, { hint, error: errors[name]?.message });

  const nameField = register("name", {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldValidate: !!errors.slug });
    },
  });

  // Whatever is typed, pasted or autofilled becomes a valid address. Emptying the box
  // hands it back to the name.
  const slugField = register("slug", {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target;
      setSlugEdited(input.value !== "");
      // Leave a half-typed accent (such as ō) alone; leaving the box tidies it.
      if ((e.nativeEvent as InputEvent | undefined)?.isComposing) return;
      const tidy = slugifyTyping(input.value);
      if (tidy === input.value) return;
      const caret = slugifyTyping(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
      setValue("slug", tidy, { shouldValidate: !!errors.slug });
      if (document.activeElement === input) input.setSelectionRange(caret, caret);
    },
    onBlur: () => setValue("slug", slugify(getValues("slug")), { shouldValidate: !!errors.slug }),
  });

  const onSubmit = handleSubmit(() =>
    startTransition(async () => {
      setResult(null);
      // The raw form values: the action checks them again with the same schema.
      const values = getValues();
      if (id === null) {
        const res = await createProperty(values);
        setResult(res);
        if (res.ok && res.id) router.push(`/admin/properties/${res.id}`);
        return;
      }
      const res = await savePropertyDetails(id, values);
      setResult(res);
      if (res.ok) reset(values);
    }),
    // A failed check hides the previous save message.
    () => setResult(null),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-name`} label="Name" error={errors.name?.message}>
          <Input {...f("name")} autoComplete="off" {...nameField} />
        </Field>
        <Field
          id={`${uid}-slug`}
          label="Web address"
          hint={
            <>
              placekeeper.co.nz/properties/{slug || "…"}
              <br />
              Made from the name. Everyone can see it, so leave out the street address.
            </>
          }
          error={errors.slug?.message}
        >
          <Input {...f("slug", true)} autoComplete="off" {...slugField} />
        </Field>
      </div>

      <Field
        id={`${uid}-addressLine`}
        label="Street address"
        hint="Only you and the property's owners see this. Never shown on the website."
        error={errors.addressLine?.message}
      >
        <Input {...f("addressLine", true)} autoComplete="off" {...register("addressLine")} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field id={`${uid}-suburb`} label="Suburb or area" error={errors.suburb?.message}>
          <Input {...f("suburb")} {...register("suburb")} />
        </Field>
        <Field id={`${uid}-town`} label="Town" error={errors.town?.message}>
          <Input {...f("town")} {...register("town")} />
        </Field>
        <Field id={`${uid}-region`} label="Region" error={errors.region?.message}>
          <select {...f("region")} className={selectClass} {...register("region")}>
            {propertyRegions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-5 sm:max-w-md">
        <Field id={`${uid}-bedrooms`} label="Bedrooms" error={errors.bedrooms?.message}>
          <Input {...f("bedrooms")} inputMode="numeric" {...register("bedrooms")} />
        </Field>
        <Field id={`${uid}-bathrooms`} label="Bathrooms" error={errors.bathrooms?.message}>
          <Input {...f("bathrooms")} inputMode="numeric" {...register("bathrooms")} />
        </Field>
        <Field id={`${uid}-sleeps`} label="Sleeps" error={errors.sleeps?.message}>
          <Input {...f("sleeps")} inputMode="numeric" {...register("sleeps")} />
        </Field>
      </div>

      <Field
        id={`${uid}-summary`}
        label="Description"
        hint="A sentence or two for the website."
        error={errors.summary?.message}
      >
        <Textarea {...f("summary", true)} rows={3} maxLength={600} {...register("summary")} />
      </Field>

      <Field
        id={`${uid}-highlights`}
        label="Highlights"
        hint={`One per line, up to ${MAX_HIGHLIGHTS}. For example: Lake views.`}
        error={errors.highlights?.message}
      >
        <Textarea {...f("highlights", true)} rows={4} {...register("highlights")} />
      </Field>

      <fieldset className="grid gap-3 rounded-lg border p-4">
        <legend className="px-1 font-semibold">Website</legend>
        <div className="flex items-center gap-2.5">
          <input id={`${uid}-showOnWebsite`} type="checkbox" className={checkboxClass} {...register("showOnWebsite")} />
          <Label htmlFor={`${uid}-showOnWebsite`}>Show on the website</Label>
        </div>
        <div className="flex items-center gap-2.5">
          <input
            id={`${uid}-featured`}
            type="checkbox"
            className={checkboxClass}
            disabled={!showOnWebsite}
            aria-describedby={errors.featured ? `${uid}-featured-error` : undefined}
            {...register("featured")}
          />
          <Label htmlFor={`${uid}-featured`}>Feature on the home page</Label>
        </div>
        {errors.featured?.message && (
          <p id={`${uid}-featured-error`} className="text-sm text-destructive">
            {errors.featured.message}
          </p>
        )}
      </fieldset>

      <Button type="submit" className="w-fit" disabled={pending}>
        {pending ? "Saving…" : id === null ? "Add property" : "Save details"}
      </Button>
      <FormStatus result={result} />
    </form>
  );
}
