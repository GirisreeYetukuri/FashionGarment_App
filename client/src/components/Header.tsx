export function Header() {
  return (
    <header className="rounded-[2.5rem] bg-white/80 p-8 shadow-panel backdrop-blur">
      <p className="text-sm font-semibold uppercase tracking-[0.28em] text-berry">
        Fashion Garment Classification & Inspiration
      </p>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
        <div>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Minimal workflow for uploading, browsing, and searching fashion inspiration.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-ink/70 sm:text-base">
            The interface follows the case study directly: upload field images, revisit them in a
            gallery, and search through structured metadata and contextual details.
          </p>
        </div>
        <div className="rounded-[2rem] bg-sand p-5 text-sm leading-6 text-ink/70">
          This is the first minimal UI slice. It assumes the backend is running on{" "}
          <code className="font-semibold text-ink">localhost:4000</code> and the database-backed API is
          already available.
        </div>
      </div>
    </header>
  );
}
