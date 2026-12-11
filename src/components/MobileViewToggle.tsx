"use client";

import { Map, List } from "lucide-react";

export type MobileView = "map" | "list";

interface MobileViewToggleProps {
  view: MobileView;
  resultCount: number;
  onChange: (view: MobileView) => void;
}

export default function MobileViewToggle({
  view,
  resultCount,
  onChange,
}: MobileViewToggleProps) {
  return (
    <div
      className="mobile-view-toggle"
      role="group"
      aria-label="Görünüm seçimi"
    >
      <button
        type="button"
        className={view === "map" ? "active" : ""}
        aria-pressed={view === "map"}
        onClick={() => onChange("map")}
      >
        <Map size={18} />
        Harita
      </button>

      <button
        type="button"
        className={view === "list" ? "active" : ""}
        aria-pressed={view === "list"}
        onClick={() => onChange("list")}
      >
        <List size={18} />
        Liste
        <span className="mobile-result-count">
          {resultCount.toLocaleString("tr-TR")}
        </span>
      </button>
    </div>
  );
}
