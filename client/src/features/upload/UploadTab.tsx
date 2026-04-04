import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { uploadImage } from "../../lib/api";

export function UploadTab() {
  const queryClient = useQueryClient();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: uploadImage,
    onSuccess: () => {
      setStatusMessage("Image uploaded successfully.");
      void queryClient.invalidateQueries({ queryKey: ["images"] });
      void queryClient.invalidateQueries({ queryKey: ["filters"] });
    },
    onError: (error) => {
      setStatusMessage(error instanceof Error ? error.message : "Upload failed.");
    },
  });

  return (
    <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <form
        className="space-y-4 rounded-[2rem] border border-black/5 bg-white p-6 shadow-panel"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const formData = new FormData(form);
          mutation.mutate(formData);
          form.reset();
        }}
      >
        <div>
          <h2 className="text-2xl font-semibold text-ink">Upload inspiration image</h2>
          <p className="mt-2 text-sm leading-6 text-ink/65">
            Keep this first step lightweight: upload the image, then add a small amount of context for
            designer, location, and time.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-ink md:col-span-2">
            <span>Image file</span>
            <input
              name="image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              required
              className="block w-full rounded-2xl border border-dashed border-black/20 bg-sand/60 px-4 py-4 text-sm"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Designer name</span>
            <input
              name="designerName"
              className="w-full rounded-2xl border border-black/10 px-4 py-3"
            />
            <p className="text-xs font-normal text-ink/50">Optional</p>
          </label>

          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Captured at</span>
            <input
              name="capturedAt"
              type="datetime-local"
              className="w-full rounded-2xl border border-black/10 px-4 py-3"
            />
            <p className="text-xs font-normal text-ink/50">Optional</p>
          </label>

          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Country</span>
            <input
              name="country"
              className="w-full rounded-2xl border border-black/10 px-4 py-3"
            />
            <p className="text-xs font-normal text-ink/50">Optional</p>
          </label>

          <label className="space-y-2 text-sm font-medium text-ink">
            <span>City</span>
            <input name="city" className="w-full rounded-2xl border border-black/10 px-4 py-3" />
            <p className="text-xs font-normal text-ink/50">Optional</p>
          </label>
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-berry disabled:cursor-not-allowed disabled:opacity-60"
        >
          {mutation.isPending ? "Uploading..." : "Upload Image"}
        </button>
      </form>

      <aside className="rounded-[2rem] border border-black/5 bg-white/80 p-6 shadow-panel">
        <h3 className="text-lg font-semibold text-ink">What this tab supports</h3>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-ink/70">
          <li>Manual upload of garment inspiration imagery.</li>
          <li>Optional context for designer, city, country, and capture date.</li>
          <li>AI and later annotations can carry the richer metadata burden.</li>
        </ul>
        {statusMessage ? (
          <p className="mt-6 rounded-2xl bg-moss/10 px-4 py-3 text-sm font-medium text-moss">
            {statusMessage}
          </p>
        ) : null}
      </aside>
    </section>
  );
}
