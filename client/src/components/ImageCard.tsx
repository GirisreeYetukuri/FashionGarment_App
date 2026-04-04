import type { ImageRecord } from "../types";

function formatDate(value: string | null) {
  if (!value) {
    return "No capture date";
  }

  return new Date(value).toLocaleDateString();
}

export function ImageCard({ image }: { image: ImageRecord }) {
  const classificationMeta = [
    image.aiClassification?.garmentType,
    image.aiClassification?.style,
    image.aiClassification?.material,
  ].filter(Boolean);

  return (
    <article className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-panel">
      <div className="aspect-[4/3] bg-sand">
        {image.imageUrl ? (
          <img
            src={`http://localhost:4000${image.imageUrl}`}
            alt={image.title ?? image.originalFilename}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink/50">
            No preview available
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

        <p className="min-h-12 text-sm leading-6 text-ink/75">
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
          <dl className="grid gap-2 text-xs text-ink/60 sm:grid-cols-2">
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
              <dt className="font-semibold uppercase tracking-wide text-ink/45">Confidence</dt>
              <dd>
                {image.aiClassification.confidence
                  ? `${Math.round(image.aiClassification.confidence * 100)}%`
                  : "Unknown"}
              </dd>
            </div>
          </dl>
        ) : null}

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
