"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type FieldError as RHFFieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, ImageUpIcon, Trash2Icon } from "lucide-react";

import { FormStatus } from "@/components/auth/form-status";
import { MarkdownArticle } from "@/components/site/markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deletePost, savePost } from "@/lib/content/actions";
import { MAX_COVER_BYTES, postFormSchema, postRegions, slugify, type PostFormInput } from "@/lib/content/posts";
import { nzLocalToIso } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { FormResult } from "@/lib/validation/auth";

/** Resizes a photo in the browser to at most 1600px wide and converts it to WebP. */
async function resizeToWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("resize"))), "image/webp", 0.85),
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: RHFFieldError;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error?.message && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error.message}
        </p>
      )}
    </div>
  );
}

export function GuideForm({
  id,
  initialValues,
  coverUrl: initialCoverUrl,
  mediaBaseUrl,
}: {
  /** Null for a new guide. */
  id: string | null;
  initialValues: PostFormInput;
  coverUrl: string | null;
  mediaBaseUrl: string;
}) {
  const router = useRouter();
  const uid = useId();
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(id !== null);
  const [coverUrl, setCoverUrl] = useState(initialCoverUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<PostFormInput>({ resolver: zodResolver(postFormSchema), defaultValues: initialValues });
  const body = useWatch({ control, name: "bodyMarkdown" }) ?? "";
  const slug = useWatch({ control, name: "slug" });
  const coverPath = useWatch({ control, name: "coverImagePath" });

  const a11y = (name: keyof PostFormInput, hint = false) => ({
    id: `${uid}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": [hint && `${uid}-${name}-hint`, errors[name] && `${uid}-${name}-error`].filter(Boolean).join(" ") || undefined,
  });

  const titleField = register("title", {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!slugEdited) setValue("slug", slugify(e.target.value), { shouldValidate: !!errors.slug });
    },
  });
  const slugField = register("slug", { onChange: () => setSlugEdited(true) });

  async function onCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Choose a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > MAX_COVER_BYTES * 4) {
      setUploadError("That photo is too large. Choose one under 20 MB.");
      return;
    }
    setUploading(true);
    try {
      const blob = await resizeToWebp(file);
      if (blob.size > MAX_COVER_BYTES) throw new Error("too large");
      const path = `posts/${crypto.randomUUID()}.webp`;
      const { error } = await createClient().storage.from("site-media").upload(path, blob, {
        contentType: "image/webp",
        cacheControl: "31536000",
      });
      if (error) throw error;
      setValue("coverImagePath", path, { shouldDirty: true });
      setCoverUrl(`${mediaBaseUrl}/${path}`);
    } catch {
      setUploadError("The photo didn't upload. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  const onSubmit = handleSubmit((v) =>
    startTransition(async () => {
      setResult(null);
      const res = await savePost(id, {
        ...v,
        region: v.region === "" ? null : (v.region as (typeof postRegions)[number]),
        publishedAt: v.publishedAtLocal ? nzLocalToIso(v.publishedAtLocal) : null,
      });
      setResult(res);
      if (!res.ok) return;
      if (!id && res.id) {
        // Next.js keeps this "new guide" screen in memory for back navigation, so
        // empty it before moving to the saved guide: the next new guide starts blank.
        reset(initialValues);
        setSlugEdited(false);
        setCoverUrl(null);
        setResult(null);
        router.replace(`/admin/website/guides/${res.id}?created=1`);
      } else {
        reset(v);
        router.refresh();
      }
    }),
  );

  const onDelete = () => {
    if (!id || !window.confirm("Delete this guide? This can't be undone.")) return;
    startTransition(async () => setResult(await deletePost(id)));
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="grid content-start gap-5 rounded-(--radius-panel) bg-card p-5 sm:p-7">
        <Field id={`${uid}-title`} label="Title" error={errors.title}>
          <Input maxLength={150} {...a11y("title")} {...titleField} />
        </Field>
        <Field
          id={`${uid}-slug`}
          label="Web address"
          error={errors.slug}
          hint={<>The guide will be at /guides/{slug || "…"}</>}
        >
          <Input maxLength={100} {...a11y("slug", true)} {...slugField} />
        </Field>
        <Field id={`${uid}-excerpt`} label="Summary" hint="One or two sentences for the guides list." error={errors.excerpt}>
          <Textarea rows={2} maxLength={300} {...a11y("excerpt", true)} {...register("excerpt")} />
        </Field>

        <div className="grid gap-4 xl:grid-cols-2">
          <Field
            id={`${uid}-bodyMarkdown`}
            label="Article"
            error={errors.bodyMarkdown}
            hint="Markdown: ## Heading, **bold**, *italic*, - list item, [link text](https://…)."
          >
            <Textarea rows={18} className="font-mono text-sm" {...a11y("bodyMarkdown", true)} {...register("bodyMarkdown")} />
          </Field>
          <div className="grid content-start gap-2">
            <p className="text-sm font-medium" id={`${uid}-preview-label`}>
              Live preview
            </p>
            <div
              role="region"
              aria-labelledby={`${uid}-preview-label`}
              className="min-h-40 rounded-xl border bg-background p-4"
            >
              {body.trim() ? (
                <MarkdownArticle className="text-base">{body}</MarkdownArticle>
              ) : (
                <p className="text-muted-foreground">Start writing to see the article here.</p>
              )}
            </div>
          </div>
        </div>

        <fieldset className="grid gap-4 border-t pt-5">
          <legend className="float-left mb-1 w-full text-sm font-semibold">Search engines (optional)</legend>
          <Field id={`${uid}-seoTitle`} label="Search title" hint="Up to 70 characters. Leave empty to use the title." error={errors.seoTitle}>
            <Input maxLength={70} {...a11y("seoTitle", true)} {...register("seoTitle")} />
          </Field>
          <Field
            id={`${uid}-seoDescription`}
            label="Search description"
            hint="Up to 160 characters. Leave empty to use the summary."
            error={errors.seoDescription}
          >
            <Textarea rows={2} maxLength={160} {...a11y("seoDescription", true)} {...register("seoDescription")} />
          </Field>
        </fieldset>
      </div>

      <div className="grid content-start gap-5">
        <div className="grid gap-5 rounded-(--radius-panel) bg-card p-5">
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-medium">Status</legend>
            {(["draft", "published"] as const).map((s) => (
              <label key={s} className="flex items-center gap-2.5">
                <input type="radio" value={s} className="size-4 accent-[#1E4D3B]" {...register("status")} />
                {s === "draft" ? "Draft (not on the website)" : "Published"}
              </label>
            ))}
          </fieldset>
          <Field
            id={`${uid}-publishedAtLocal`}
            label="Publish date (NZ time)"
            hint="Leave empty to publish now. A future date schedules it."
            error={errors.publishedAtLocal}
          >
            <Input type="datetime-local" {...a11y("publishedAtLocal", true)} {...register("publishedAtLocal")} />
          </Field>
          <Field id={`${uid}-region`} label="Region" error={errors.region}>
            <select
              className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
              {...a11y("region")}
              {...register("region")}
            >
              <option value="">All regions</option>
              {postRegions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={pending || uploading}>
              {pending ? "Saving…" : "Save"}
            </Button>
            {id && (
              <Button asChild variant="outline">
                <a href={`/admin/website/preview?guide=${initialValues.slug}`} target="_blank" rel="noopener">
                  <EyeIcon aria-hidden="true" /> Preview
                  <span className="sr-only"> (opens in a new tab, shows the last saved version)</span>
                </a>
              </Button>
            )}
          </div>
          <FormStatus result={result} />
        </div>

        <fieldset className="grid gap-4 rounded-(--radius-panel) bg-card p-5">
          <legend className="sr-only">Cover image</legend>
          <p className="text-sm font-medium" aria-hidden="true">
            Cover image
          </p>
          {coverPath && coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded photo from Supabase Storage
            <img src={coverUrl} alt="" className="aspect-[3/2] w-full rounded-xl border object-cover" />
          ) : (
            <p className="text-sm text-muted-foreground">No cover image. Guides look fine without one.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" disabled={uploading}>
              <label htmlFor={`${uid}-cover`} className="cursor-pointer">
                <ImageUpIcon aria-hidden="true" /> {uploading ? "Uploading…" : coverPath ? "Replace photo" : "Upload photo"}
              </label>
            </Button>
            <input
              id={`${uid}-cover`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={onCoverChange}
            />
            {coverPath && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setValue("coverImagePath", null, { shouldDirty: true })}
              >
                Remove photo
              </Button>
            )}
          </div>
          {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
          {coverPath && (
            <Field
              id={`${uid}-coverImageAlt`}
              label="Describe the photo"
              hint="For people using screen readers, for example “Sunset over Lake Taupō from Acacia Bay”."
              error={errors.coverImageAlt}
            >
              <Input maxLength={200} {...a11y("coverImageAlt", true)} {...register("coverImageAlt")} />
            </Field>
          )}
        </fieldset>

        {id && (
          <Button type="button" variant="ghost" className="w-fit text-destructive" disabled={pending} onClick={onDelete}>
            <Trash2Icon aria-hidden="true" /> Delete guide
          </Button>
        )}
      </div>
    </form>
  );
}
