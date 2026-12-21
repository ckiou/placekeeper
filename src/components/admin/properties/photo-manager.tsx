"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { ArrowDownIcon, ArrowUpIcon, ImageUpIcon, StarIcon, Trash2Icon } from "lucide-react";

import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptedImageTypes, resizeToWebp } from "@/lib/images/resize";
import {
  addPropertyPhotos,
  deletePhoto,
  movePhoto,
  setCoverPhoto,
  updatePhotoAlt,
} from "@/lib/properties/admin-actions";
import { newPhotoPath } from "@/lib/properties/photos";
import { createClient } from "@/lib/supabase/client";
import type { FormResult } from "@/lib/validation/auth";
import { MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/lib/validation/properties";

export type AdminPhoto = { id: string; url: string; alt: string; isCover: boolean };

type Pending = { key: string; file: File; preview: string; alt: string };

/** Upload, describe, reorder, choose the cover and delete a property's photos. */
export function PhotoManager({ propertyId, photos }: { propertyId: string; photos: AdminPhoto[] }) {
  const uid = useId();
  const [queue, setQueue] = useState<Pending[]>([]);
  const [result, setResult] = useState<FormResult | null>(null);
  const [busy, startTransition] = useTransition();
  const room = MAX_PHOTOS - photos.length;

  // Free the preview images when they leave the queue, and when the page closes.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const all = previews.current;
    return () => all.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const dropFromQueue = (keys: Set<string>) =>
    setQueue((q) => {
      for (const p of q) {
        if (!keys.has(p.key)) continue;
        URL.revokeObjectURL(p.preview);
        previews.current.delete(p.preview);
      }
      return q.filter((p) => !keys.has(p.key));
    });

  function onChoose(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setResult(null);
    const usable = files.filter((f) => acceptedImageTypes.includes(f.type) && f.size <= MAX_PHOTO_BYTES * 4);
    if (usable.length < files.length) setResult({ ok: false, message: "Some files were skipped: choose JPEG, PNG or WebP photos under 20 MB." });
    const space = room - queue.length;
    if (usable.length > space) setResult({ ok: false, message: `A property can have up to ${MAX_PHOTOS} photos.` });
    setQueue((q) => [
      ...q,
      ...usable.slice(0, Math.max(0, space)).map((file) => {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        return { key: crypto.randomUUID(), file, preview, alt: "" };
      }),
    ]);
  }

  const upload = () =>
    startTransition(async () => {
      setResult(null);
      if (queue.some((p) => !p.alt.trim())) {
        setResult({ ok: false, message: "Describe each photo before uploading (for people who can't see it)." });
        return;
      }
      const supabase = createClient();
      const uploaded: { path: string; alt: string }[] = [];
      try {
        for (const item of queue) {
          const blob = await resizeToWebp(item.file);
          if (blob.size > MAX_PHOTO_BYTES) throw new Error("too large");
          const path = newPhotoPath(propertyId);
          const { error } = await supabase.storage
            .from("property-photos")
            .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
          if (error) throw error;
          uploaded.push({ path, alt: item.alt.trim() });
        }
      } catch {
        if (uploaded.length) await supabase.storage.from("property-photos").remove(uploaded.map((u) => u.path));
        setResult({ ok: false, message: "The photos didn't upload. Please try again." });
        return;
      }
      const res = await addPropertyPhotos(propertyId, uploaded);
      setResult(res);
      if (res.ok) dropFromQueue(new Set(queue.map((p) => p.key)));
    });

  const run = (action: () => Promise<FormResult>) =>
    startTransition(async () => {
      setResult(null);
      const res = await action();
      if (res.message) setResult(res);
    });

  return (
    <div className="grid gap-6">
      {photos.length === 0 ? (
        <p className="text-muted-foreground">No photos yet. Until you add some, the website shows an illustration.</p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Photos, in the order the website shows them">
          {photos.map((photo, index) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              index={index}
              count={photos.length}
              busy={busy}
              onSaveAlt={(alt) => run(() => updatePhotoAlt(photo.id, alt))}
              onMove={(direction) => run(() => movePhoto(photo.id, direction))}
              onCover={() => run(() => setCoverPhoto(photo.id))}
              onDelete={() => {
                if (window.confirm("Delete this photo? This can't be undone.")) run(() => deletePhoto(photo.id));
              }}
            />
          ))}
        </ol>
      )}

      {queue.length > 0 && (
        <div className="grid gap-4 rounded-lg border-2 border-dashed p-4">
          <p className="font-semibold">
            Ready to upload ({queue.length}). Describe each photo for people who can&apos;t see it.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {queue.map((item, i) => (
              <li key={item.key} className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview before upload */}
                <img src={item.preview} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
                <div className="grid flex-1 content-start gap-2">
                  <Label htmlFor={`${uid}-new-${item.key}`}>Description of photo {i + 1}</Label>
                  <Input
                    id={`${uid}-new-${item.key}`}
                    value={item.alt}
                    maxLength={200}
                    placeholder="e.g. Deck looking over the lake"
                    onChange={(e) => setQueue((q) => q.map((p) => (p.key === item.key ? { ...p, alt: e.target.value } : p)))}
                  />
                  <button
                    type="button"
                    className="w-fit text-sm underline underline-offset-4"
                    onClick={() => dropFromQueue(new Set([item.key]))}
                  >
                    Don&apos;t upload this one
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Button type="button" className="w-fit" onClick={upload} disabled={busy}>
            <ImageUpIcon aria-hidden="true" /> {busy ? "Uploading…" : `Upload ${queue.length === 1 ? "photo" : `${queue.length} photos`}`}
          </Button>
        </div>
      )}

      {room - queue.length > 0 && (
        <div>
          <Button asChild variant="outline" disabled={busy}>
            <label htmlFor={`${uid}-files`} className="cursor-pointer">
              <ImageUpIcon aria-hidden="true" /> Choose photos
            </label>
          </Button>
          <input
            id={`${uid}-files`}
            type="file"
            multiple
            accept={acceptedImageTypes.join(",")}
            className="sr-only"
            onChange={onChoose}
          />
          <p className="mt-2 text-sm text-muted-foreground">
            JPEG, PNG or WebP. Resized to 1600 pixels wide before upload. Up to {MAX_PHOTOS} photos.
          </p>
        </div>
      )}
      <FormStatus result={result} />
    </div>
  );
}

function PhotoCard({
  photo,
  index,
  count,
  busy,
  onSaveAlt,
  onMove,
  onCover,
  onDelete,
}: {
  photo: AdminPhoto;
  index: number;
  count: number;
  busy: boolean;
  onSaveAlt: (alt: string) => void;
  onMove: (direction: "up" | "down") => void;
  onCover: () => void;
  onDelete: () => void;
}) {
  const uid = useId();
  const [alt, setAlt] = useState(photo.alt);
  const n = index + 1;
  return (
    <li className="grid content-start gap-3 rounded-lg border p-3">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- photo from Supabase Storage */}
        <img src={photo.url} alt={photo.alt} className="aspect-[4/3] w-full rounded-md object-cover" />
        {photo.isCover && (
          <span className="absolute top-2 left-2 rounded-full border-2 border-foreground bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
            Cover
          </span>
        )}
      </div>
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onSaveAlt(alt);
        }}
      >
        <Label htmlFor={`${uid}-alt`}>Description of photo {n}</Label>
        <div className="flex gap-2">
          <Input id={`${uid}-alt`} value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} />
          <Button type="submit" variant="outline" disabled={busy || alt.trim() === photo.alt || !alt.trim()}>
            Save
          </Button>
        </div>
      </form>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="icon-lg" disabled={busy || index === 0} onClick={() => onMove("up")} aria-label={`Move photo ${n} earlier`}>
          <ArrowUpIcon aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          disabled={busy || index === count - 1}
          onClick={() => onMove("down")}
          aria-label={`Move photo ${n} later`}
        >
          <ArrowDownIcon aria-hidden="true" />
        </Button>
        {!photo.isCover && (
          <Button type="button" variant="outline" disabled={busy} onClick={onCover}>
            <StarIcon aria-hidden="true" /> Make cover
          </Button>
        )}
        <Button type="button" variant="outline" size="icon-lg" disabled={busy} onClick={onDelete} aria-label={`Delete photo ${n}`}>
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
