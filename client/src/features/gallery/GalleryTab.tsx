import { ImageCard } from "../../components/ImageCard";
import type { ImageRecord } from "../../types";

export function GalleryTab({ images }: { images: ImageRecord[] }) {
  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-ink">Image gallery</h2>
          <p className="mt-2 text-sm text-ink/65">
            Browse the uploaded library visually, including AI descriptions and saved tags.
          </p>
        </div>
        <div className="rounded-full bg-white px-4 py-2 text-sm font-medium text-ink shadow-panel">
          {images.length} items
        </div>
      </div>

      {images.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-black/15 bg-white/70 p-10 text-center text-sm text-ink/60">
          No images yet. Upload one from the first tab to populate the gallery.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {images.map((image) => (
            <ImageCard key={image.id} image={image} />
          ))}
        </div>
      )}
    </section>
  );
}
