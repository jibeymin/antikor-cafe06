"use client";

import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme, type ThemeMode } from "./ThemeProvider";

const themeOptions = [
  {
    value: "light",
    label: "Açık tema",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Koyu tema",
    icon: Moon,
  },
  {
    value: "system",
    label: "Sistem teması",
    icon: Monitor,
  },
] as const;

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="theme-toggle" role="group" aria-label="Tema seçimi">
      {themeOptions.map((option) => {
        const Icon = option.icon;
        const isActive = theme === option.value;

        return (
          <button
            key={option.value}
            type="button"
            className={`theme-toggle-button ${isActive ? "active" : ""}`}
            onClick={() => setTheme(option.value as ThemeMode)}
            title={option.label}
            aria-label={option.label}
            aria-pressed={isActive}
          >
            <Icon size={18} strokeWidth={1.8} />
          </button>
        );
      })}
    </div>
  );
}
