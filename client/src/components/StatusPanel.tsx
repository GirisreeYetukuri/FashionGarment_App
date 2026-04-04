type StatusPanelProps = {
  state: "loading" | "error";
  message?: string;
};

export function StatusPanel({ state, message }: StatusPanelProps) {
  if (state === "loading") {
    return (
      <div className="rounded-[2rem] bg-white/80 p-8 text-sm text-ink/60 shadow-panel">
        Loading app data...
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] bg-white/80 p-8 text-sm text-berry shadow-panel">
      {message ?? "Unable to load the application data."}
    </div>
  );
}
