import { cn } from "@/lib/utils";
import { PhotoPlaceholder } from "./photo-placeholder";

/**
 * A property's photo, or the region's soft illustration tint while it has none.
 * Photos are already resized (1600px WebP) when uploaded, so a plain <img> is fine.
 */
export function PropertyPhoto({
  photo,
  region,
  name,
  className,
  priority = false,
}: {
  photo: { url: string; alt: string } | null;
  region: string;
  name: string;
  className?: string;
  priority?: boolean;
}) {
  if (!photo) {
    return (
      <PhotoPlaceholder
        tone={region === "Auckland" ? "vine" : "lake"}
        caption={`Photo: ${name} (photos coming soon)`}
        className={className}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- photo from Supabase Storage, resized on upload
    <img
      src={photo.url}
      alt={photo.alt}
      data-slot="photo"
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("w-full rounded-(--radius-photo) object-cover", className)}
    />
  );
}
