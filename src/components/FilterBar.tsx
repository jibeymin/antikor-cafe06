"use client";

import {
  Search,
  MapPin,
  Phone,
  Image as ImageIcon,
  SlidersHorizontal,
  X,
} from "lucide-react";

export interface DistrictItem {
  slug: string;
  name: string;
  center: {
    lat: number;
    lng: number;
  };
  cafeCount: number;
}

export interface CafeFilters {
  q: string;
  district: string;
  hasPhone: boolean;
  hasImage: boolean;
}

export const DEFAULT_FILTERS: CafeFilters = {
  q: "",
  district: "",
  hasPhone: false,
  hasImage: false,
};

interface FilterBarProps {
  filters: CafeFilters;
  districts: DistrictItem[];
  resultCount: number;
  totalCount: number;
  districtsLoading: boolean;
  districtsError: boolean;
  onChange: (filters: CafeFilters) => void;
}

export default function FilterBar({
  filters,
  districts,
  resultCount,
  totalCount,
  districtsLoading,
  districtsError,
  onChange,
}: FilterBarProps) {
  const activeCount =
    Number(Boolean(filters.q.trim())) +
    Number(Boolean(filters.district)) +
    Number(filters.hasPhone) +
    Number(filters.hasImage);

  function update<K extends keyof CafeFilters>(key: K, value: CafeFilters[K]) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  return (
    <section className="filter-bar" aria-label="Kafe filtreleri">
      <div className="filter-bar-header">
        <div className="filter-bar-title">
          <SlidersHorizontal size={18} />

          <h2>Filtreler</h2>

          {activeCount > 0 && (
            <span className="filter-count">{activeCount}</span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            className="filter-reset"
            onClick={() => onChange(DEFAULT_FILTERS)}
          >
            <X size={14} />
            Filtreleri temizle
          </button>
        )}
      </div>

      <div className="filter-controls">
        <div className="filter-search">
          <Search size={19} />

          <input
            type="search"
            placeholder="Kafe adı veya adres ara..."
            aria-label="Kafe ara"
            value={filters.q}
            onChange={(event) => update("q", event.target.value)}
          />

          {filters.q && (
            <button
              type="button"
              aria-label="Aramayı temizle"
              onClick={() => update("q", "")}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="filter-district">
          <MapPin size={18} />

          <select
            value={filters.district}
            aria-label="İlçe seç"
            disabled={districtsLoading || districtsError}
            onChange={(event) => update("district", event.target.value)}
          >
            <option value="">
              {districtsLoading
                ? "İlçeler yükleniyor..."
                : districtsError
                  ? "İlçeler alınamadı"
                  : "Tüm ilçeler"}
            </option>

            {districts.map((district) => (
              <option key={district.slug} value={district.slug}>
                {district.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className={`filter-chip ${filters.hasPhone ? "active" : ""}`}
          aria-pressed={filters.hasPhone}
          onClick={() => update("hasPhone", !filters.hasPhone)}
        >
          <Phone size={16} />
          Telefonu olanlar
        </button>

        <button
          type="button"
          className={`filter-chip ${filters.hasImage ? "active" : ""}`}
          aria-pressed={filters.hasImage}
          onClick={() => update("hasImage", !filters.hasImage)}
        >
          <ImageIcon size={16} />
          Görseli olanlar
        </button>
      </div>

      <div className="filter-result" aria-live="polite">
        <strong>{resultCount.toLocaleString("tr-TR")}</strong>

        {" / "}

        {totalCount.toLocaleString("tr-TR")}

        {" kafe gösteriliyor"}
      </div>
    </section>
  );
}
