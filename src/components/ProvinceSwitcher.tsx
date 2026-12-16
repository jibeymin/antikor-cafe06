"use client";

import { MapPin } from "lucide-react";

import {
  PROVINCE_OPTIONS,
  type ProvinceOption,
  type ProvinceSlug,
} from "@/config/provinces";

interface ProvinceSwitcherProps {
  province: ProvinceSlug;
  onChange: (province: ProvinceSlug) => void;
  provinces?: readonly ProvinceOption[];
}

export default function ProvinceSwitcher({
  province,
  onChange,
  provinces = PROVINCE_OPTIONS,
}: ProvinceSwitcherProps) {
  return (
    <div className="province-switcher">
      <div className="province-switcher-label">
        <MapPin size={17} aria-hidden="true" />
        <span>İl seçiniz</span>
      </div>

      <div
        className="province-switcher-control"
        role="group"
        aria-label="İl seçimi"
      >
        {provinces.map((item) => {
          const isActive = province === item.slug;

          return (
            <button
              key={item.slug}
              type="button"
              className={`province-option ${isActive ? "active" : ""}`}
              aria-pressed={isActive}
              onClick={() => {
                if (!isActive) {
                  onChange(item.slug);
                }
              }}
            >
              <span className="province-plate">{item.plateCode}</span>

              <span className="province-name">{item.name}</span>

              {isActive && (
                <span className="province-active-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
