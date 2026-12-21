"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { get, useFieldArray, useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownArticle } from "@/components/site/markdown";
import type {
  BooleanField,
  Field,
  MarkdownField,
  ObjectListField,
  TextField,
  TextListField,
} from "@/lib/content/sections";

/**
 * Form fields built from a section's field descriptions (src/lib/content/sections.ts).
 * Used inside a React Hook Form <FormProvider>.
 */

type FieldProps<F> = { field: F; path: string; idPrefix: string };

const toId = (idPrefix: string, path: string) => `${idPrefix}-${path.replace(/\./g, "-")}`;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

/** The message for a field, or for a list as a whole (min/max). */
function useErrorMessage(path: string): string | undefined {
  const {
    formState: { errors },
  } = useFormContext();
  const error = get(errors, path) as { message?: string; root?: { message?: string } } | undefined;
  return error?.message ?? error?.root?.message;
}

export function FieldInput({ field, path, idPrefix }: FieldProps<Field>) {
  switch (field.kind) {
    case "text":
      return <TextInput field={field} path={path} idPrefix={idPrefix} />;
    case "boolean":
      return <BooleanInput field={field} path={path} idPrefix={idPrefix} />;
    case "textList":
      return <TextListInput field={field} path={path} idPrefix={idPrefix} />;
    case "objectList":
      return <ObjectListInput field={field} path={path} idPrefix={idPrefix} />;
    case "markdown":
      return <MarkdownInput field={field} path={path} idPrefix={idPrefix} />;
  }
}

/** A Markdown textarea with a live preview, drawn the way the website shows it. */
function MarkdownInput({ field, path, idPrefix }: FieldProps<MarkdownField>) {
  const { register, control } = useFormContext();
  const value = (useWatch({ control, name: path }) as string | undefined) ?? "";
  const id = toId(idPrefix, path);
  const message = useErrorMessage(path);
  const describedBy = [field.hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="grid content-start gap-2">
        <Label htmlFor={id}>{field.label}</Label>
        <Textarea
          id={id}
          rows={20}
          maxLength={field.max}
          className="font-mono text-sm"
          aria-invalid={message ? true : undefined}
          aria-describedby={describedBy}
          {...register(path)}
        />
        {field.hint && (
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            {field.hint}
          </p>
        )}
        <FieldError id={`${id}-error`} message={message} />
      </div>
      <div className="grid content-start gap-2">
        <p className="text-sm font-medium" id={`${id}-preview-label`}>
          Live preview
        </p>
        <div
          role="region"
          aria-labelledby={`${id}-preview-label`}
          className="max-h-[36rem] min-h-40 overflow-y-auto rounded-xl border bg-background p-4"
        >
          {value.trim() ? (
            <MarkdownArticle className="text-base">{value}</MarkdownArticle>
          ) : (
            <p className="text-muted-foreground">Start writing to see it here.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function TextInput({ field, path, idPrefix }: FieldProps<TextField>) {
  const { register } = useFormContext();
  const id = toId(idPrefix, path);
  const message = useErrorMessage(path);
  const describedBy = [field.hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const props = {
    id,
    maxLength: field.max,
    "aria-invalid": message ? true : undefined,
    "aria-describedby": describedBy,
    ...register(path),
  };
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{field.label}</Label>
      {field.multiline ? <Textarea rows={3} {...props} /> : <Input {...props} />}
      {field.hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {field.hint}
        </p>
      )}
      <FieldError id={`${id}-error`} message={message} />
    </div>
  );
}

function BooleanInput({ field, path, idPrefix }: FieldProps<BooleanField>) {
  const { register } = useFormContext();
  const id = toId(idPrefix, path);
  return (
    <div className="flex items-center gap-2.5">
      <input id={id} type="checkbox" className="size-5 accent-[#1E4D3B]" {...register(path)} />
      <Label htmlFor={id}>{field.label}</Label>
    </div>
  );
}

function ListButtons({
  index,
  count,
  min,
  itemLabel,
  onMove,
  onRemove,
  fixed,
}: {
  index: number;
  count: number;
  min: number;
  itemLabel: string;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  fixed?: boolean;
}) {
  if (fixed) return null;
  const n = index + 1;
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Move ${itemLabel.toLowerCase()} ${n} up`}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        <ArrowUpIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Move ${itemLabel.toLowerCase()} ${n} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <ArrowDownIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={`Remove ${itemLabel.toLowerCase()} ${n}`}
        disabled={count <= min}
        onClick={() => onRemove(index)}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </div>
  );
}

/** A list of short texts (e.g. promises, paragraphs). Controlled, so reordering is reliable. */
function TextListInput({ field, path, idPrefix }: FieldProps<TextListField>) {
  const { control, setValue, getValues } = useFormContext();
  const items = (useWatch({ control, name: path }) as string[] | undefined) ?? [];
  const listMessage = useErrorMessage(path);
  const {
    formState: { errors },
  } = useFormContext();
  const long = field.itemMax > 120;

  const update = (next: string[]) => setValue(path, next, { shouldDirty: true, shouldValidate: true });
  const move = (from: number, to: number) => {
    const next = [...(getValues(path) as string[])];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update(next);
  };

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 text-sm font-medium">{field.label}</legend>
      {items.map((value, i) => {
        const id = toId(idPrefix, `${path}.${i}`);
        const message = (get(errors, `${path}.${i}`) as { message?: string } | undefined)?.message;
        const inputProps = {
          id,
          value,
          maxLength: field.itemMax,
          "aria-invalid": message ? true : undefined,
          "aria-describedby": message ? `${id}-error` : undefined,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setValue(`${path}.${i}`, e.target.value, { shouldDirty: true, shouldValidate: !!message }),
        };
        return (
          <div key={i} className="grid gap-1.5">
            <Label htmlFor={id} className="text-muted-foreground">
              {field.itemLabel} {i + 1}
            </Label>
            <div className="flex items-start gap-2">
              {long ? <Textarea rows={3} {...inputProps} /> : <Input {...inputProps} />}
              <ListButtons
                index={i}
                count={items.length}
                min={field.min}
                itemLabel={field.itemLabel}
                fixed={field.fixed}
                onMove={move}
                onRemove={(index) => update(items.filter((_, j) => j !== index))}
              />
            </div>
            <FieldError id={`${id}-error`} message={message} />
          </div>
        );
      })}
      {!field.fixed && items.length < field.max && (
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => update([...items, ""])}>
          <PlusIcon aria-hidden="true" /> Add {field.itemLabel.toLowerCase()}
        </Button>
      )}
      <FieldError id={toId(idPrefix, `${path}-list-error`)} message={listMessage} />
    </fieldset>
  );
}

function emptyItem(fields: ObjectListField["fields"]): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((f) => [f.name, f.kind === "boolean" ? false : f.kind === "textList" ? Array(f.min).fill("") : ""]),
  );
}

/** A list of groups of fields (e.g. steps, service levels, table rows). */
function ObjectListInput({ field, path, idPrefix }: FieldProps<ObjectListField>) {
  const { control } = useFormContext();
  const { fields: items, append, remove, move } = useFieldArray({ control, name: path });
  const listMessage = useErrorMessage(path);

  return (
    <fieldset className="grid gap-4">
      <legend className="mb-2 text-sm font-medium">{field.label}</legend>
      {items.map((item, i) => (
        <div key={item.id} className="grid gap-4 rounded-xl border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {field.itemLabel} {i + 1}
            </p>
            <ListButtons
              index={i}
              count={items.length}
              min={field.min}
              itemLabel={field.itemLabel}
              onMove={move}
              onRemove={remove}
            />
          </div>
          {field.fields.map((sub) => (
            <FieldInput key={sub.name} field={sub} path={`${path}.${i}.${sub.name}`} idPrefix={idPrefix} />
          ))}
        </div>
      ))}
      {items.length < field.max && (
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => append(emptyItem(field.fields))}>
          <PlusIcon aria-hidden="true" /> Add {field.itemLabel.toLowerCase()}
        </Button>
      )}
      <FieldError id={toId(idPrefix, `${path}-list-error`)} message={listMessage} />
    </fieldset>
  );
}
