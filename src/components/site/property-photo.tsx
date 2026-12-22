import { samplePhotoFor } from "@/content/sample-photos";
import { cn } from "@/lib/utils";
import { PhotoPlaceholder } from "./photo-placeholder";

/**
 * A property's photo. While it has none: a labelled sample photo for the sample
 * properties, or the region's soft illustration tint for a real one.
 * Photos are already resized (1600px WebP) when uploaded, so a plain <img> is fine.
 */
export function PropertyPhoto({
  photo,
  slug,
  region,
  name,
  className,
  priority = false,
}: {
  photo: { url: string; alt: string } | null;
  slug: string;
  region: string;
  name: string;
  className?: string;
  priority?: boolean;
}) {
  const sample = photo ? null : samplePhotoFor(slug);
  const shown = photo ?? sample;
  if (!shown) {
    return (
      <PhotoPlaceholder
        tone={region === "Auckland" ? "vine" : "lake"}
        caption={`Photo: ${name} (photos coming soon)`}
        className={className}
      />
    );
  }
  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- already resized (on upload, or the saved sample)
    <img
      src={shown.url}
      alt={shown.alt}
      data-slot="photo"
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("w-full rounded-(--radius-photo) object-cover", className)}
    />
  );
  if (!sample) return image;
  return (
    <div className="relative">
      {image}
      {/* The alt text already says it's a sample. */}
      <span aria-hidden="true" data-slot="photo-caption" className="absolute bottom-4 left-4 text-xs">
        Sample photo
      </span>
    </div>
  );
}
