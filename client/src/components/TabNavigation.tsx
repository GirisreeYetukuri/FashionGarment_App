import { tabs, type TabKey } from "../constants";

type TabNavigationProps = {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
};

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <nav className="mt-8 grid gap-4 md:grid-cols-3">
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            className={`rounded-[2rem] border px-5 py-5 text-left transition ${
              isActive
                ? "border-transparent bg-ink text-white shadow-panel"
                : "border-black/8 bg-white/80 text-ink hover:border-clay/50 hover:bg-white"
            }`}
          >
            <div className="text-lg font-semibold">{tab.label}</div>
            <p className={`mt-2 text-sm leading-6 ${isActive ? "text-white/75" : "text-ink/60"}`}>
              {tab.description}
            </p>
          </button>
        );
      })}
    </nav>
  );
}
