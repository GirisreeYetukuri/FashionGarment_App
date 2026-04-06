import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createAnnotation } from "../lib/api";
import type { ImageRecord } from "../types";

function formatDate(value: string | null) {
  if (!value) {
    return "No capture date";
  }

  return new Date(value).toLocaleDateString();
}

function formatList(values: string[]) {
  return values.length > 0 ? values.join(", ") : "Unknown";
}

export function ImageCard({ image }: { image: ImageRecord }) {
  const queryClient = useQueryClient();
  const [hasImageError, setHasImageError] = useState(false);
  const [annotationNote, setAnnotationNote] = useState("");
  const [annotationAuthor, setAnnotationAuthor] = useState("");
  const classificationMeta = [
    image.aiClassification?.garmentType,
    image.aiClassification?.style,
    image.aiClassification?.material,
  ].filter(Boolean);
  const imageSrc = image.imageUrl ? `http://localhost:4000${image.imageUrl}` : null;
  const annotationMutation = useMutation({
    mutationFn: () =>
      createAnnotation(image.id, {
        note: annotationNote,
        createdBy: annotationAuthor.trim() || undefined,
      }),
    onSuccess: () => {
      setAnnotationNote("");
      void queryClient.invalidateQueries({ queryKey: ["images"] });
      void queryClient.invalidateQueries({ queryKey: ["images", "gallery"] });
      void queryClient.invalidateQueries({ queryKey: ["images", "search"] });
    },
  });

  return (
    <article className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-panel">
      <div className="aspect-[4/3] bg-sand">
        {imageSrc && !hasImageError ? (
          <img
            src={imageSrc}
            alt={image.title ?? image.originalFilename}
            className="h-full w-full object-cover"
            onError={() => setHasImageError(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center text-sm text-ink/50">
            {image.imageUrl ? "Image file is no longer available" : "No preview available"}
          </div>
        )}
      </div>
      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-ink">
              {image.title ?? image.originalFilename}
            </h3>
            <p className="text-sm text-ink/60">
              {image.designerName ?? "Unknown designer"} · {formatDate(image.capturedAt)}
            </p>
          </div>
          <span className="rounded-full bg-moss/10 px-3 py-1 text-xs font-semibold text-moss">
            {image.classificationStatus}
          </span>
        </div>

        <div className="text-sm text-ink/70">
          {[image.continent, image.country, image.city].filter(Boolean).join(", ") || "No location"}
        </div>

        <p className="text-sm leading-6 text-ink/75">
          {image.aiClassification?.description ?? image.notes ?? "No description yet."}
        </p>

        {classificationMeta.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {classificationMeta.map((item) => (
              <span
                key={item}
                className="rounded-full bg-moss/10 px-3 py-1 text-xs font-semibold text-moss"
              >
                {item}
              </span>
            ))}
          </div>
        ) : null}

        {image.aiClassification ? (
          <details className="rounded-2xl border border-black/5 bg-sand/40 px-4 py-3">
            <summary className="cursor-pointer list-none text-sm font-semibold text-ink">
              AI Metadata
              <span className="ml-2 text-xs font-normal text-ink/55">
                {image.aiClassification.garmentType ?? "Unknown type"} ·{" "}
                {image.aiClassification.confidence
                  ? `${Math.round(image.aiClassification.confidence * 100)}% confidence`
                  : "confidence unavailable"}
              </span>
            </summary>
            <dl className="mt-3 grid gap-3 text-xs text-ink/60 sm:grid-cols-2">
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Garment Type</dt>
                <dd>{image.aiClassification.garmentType ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Style</dt>
                <dd>{image.aiClassification.style ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Material</dt>
                <dd>{image.aiClassification.material ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Occasion</dt>
                <dd>{image.aiClassification.occasion ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Season</dt>
                <dd>{image.aiClassification.season ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Pattern</dt>
                <dd>{image.aiClassification.pattern ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Consumer</dt>
                <dd>{image.aiClassification.consumerProfile ?? "Unknown"}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Confidence</dt>
                <dd>
                  {image.aiClassification.confidence
                    ? `${Math.round(image.aiClassification.confidence * 100)}%`
                    : "Unknown"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Color Palette</dt>
                <dd>{formatList(image.aiClassification.colorPalette)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Trend Notes</dt>
                <dd>{formatList(image.aiClassification.trendNotes)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold uppercase tracking-wide text-ink/45">Location Context</dt>
                <dd>{image.aiClassification.locationContext ?? "Unknown"}</dd>
              </div>
            </dl>
          </details>
        ) : null}

        {image.notes ? (
          <div className="rounded-2xl bg-sand/70 px-4 py-3 text-xs leading-6 text-ink/65">
            <span className="font-semibold uppercase tracking-wide text-ink/45">User Notes</span>
            <p className="mt-1">{image.notes}</p>
          </div>
        ) : null}

        <details className="rounded-2xl border border-black/5 bg-white/80 px-4 py-3">
          <summary className="cursor-pointer list-none text-sm font-semibold text-ink">
            Designer Annotations
            <span className="ml-2 text-xs font-normal text-ink/55">
              {image.annotations.length} note{image.annotations.length === 1 ? "" : "s"}
            </span>
          </summary>
          <div className="mt-3 space-y-3">
            <p className="text-xs leading-5 text-ink/55">
              Notes added by designers stay separate from the AI-generated metadata above.
            </p>

            {image.annotations.length > 0 ? (
              <div className="space-y-2">
                {image.annotations.map((annotation) => (
                  <div
                    key={annotation.id}
                    className="rounded-2xl bg-clay/10 px-4 py-3 text-xs leading-6 text-ink/70"
                  >
                    <div className="font-semibold text-ink">
                      {annotation.createdBy ?? "Designer note"}
                    </div>
                    <p>{annotation.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink/50">No designer annotations yet.</p>
            )}

            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();

                if (!annotationNote.trim()) {
                  return;
                }

                annotationMutation.mutate();
              }}
            >
              <input
                value={annotationAuthor}
                onChange={(event) => setAnnotationAuthor(event.target.value)}
                placeholder="Designer name (optional)"
                className="w-full rounded-2xl border border-black/10 px-4 py-3 text-sm"
              />
              <textarea
                value={annotationNote}
                onChange={(event) => setAnnotationNote(event.target.value)}
                rows={3}
                placeholder="Add your observation, styling cue, or design note."
                className="w-full rounded-2xl border border-black/10 px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={annotationMutation.isPending || !annotationNote.trim()}
                className="rounded-full bg-clay px-5 py-2 text-xs font-semibold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
              >
                {annotationMutation.isPending ? "Saving note..." : "Add Designer Note"}
              </button>
              {annotationMutation.error ? (
                <p className="text-xs text-red-600">
                  {annotationMutation.error instanceof Error
                    ? annotationMutation.error.message
                    : "Unable to save note."}
                </p>
              ) : null}
            </form>
          </div>
        </details>

        <div className="flex flex-wrap gap-2">
          {image.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-full bg-clay/15 px-3 py-1 text-xs font-medium text-clay"
            >
              {tag.name}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
