"use client";

import { useState } from "react";

import { Coffee, MapPin, Phone, ChevronRight, ArrowRight } from "lucide-react";

import type { CafeMapItem } from "./CafeMap";

interface CafeCardProps {
  cafe: CafeMapItem;
  selected?: boolean;
  onSelect: (cafe: CafeMapItem) => void;
  onDetails?: (cafe: CafeMapItem) => void;
}

function CafeImage({ cafe }: { cafe: CafeMapItem }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="cafe-card-image">
      {cafe.imageUrl && !imageError ? (
        <img
          src={cafe.imageUrl}
          alt={cafe.name}
          loading="lazy"
          decoding="async"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="cafe-image-fallback">
          <Coffee size={30} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

export default function CafeCard({
  cafe,
  selected = false,
  onSelect,
  onDetails,
}: CafeCardProps) {
  const hasLocation =
    typeof cafe.lat === "number" &&
    typeof cafe.lng === "number" &&
    Number.isFinite(cafe.lat) &&
    Number.isFinite(cafe.lng) &&
    Math.abs(cafe.lat) <= 90 &&
    Math.abs(cafe.lng) <= 180;

  return (
    <article className={`cafe-card ${selected ? "selected" : ""}`}>
      <button
        type="button"
        className="cafe-card-main"
        onClick={() => onSelect(cafe)}
        aria-pressed={selected}
      >
        <CafeImage key={`${cafe.id}-${cafe.imageUrl}`} cafe={cafe} />

        <div className="cafe-card-content">
          <h3>{cafe.name}</h3>

          <div className="cafe-card-district">
            <MapPin size={13} />

            <span>{cafe.districtName || "Ankara"}</span>
          </div>

          <p className="cafe-card-address">
            {cafe.address || "Adres bilgisi yok"}
          </p>

          <div className={`cafe-card-phone ${cafe.phone ? "available" : ""}`}>
            <Phone size={12} />

            <span>{cafe.phone ? "Telefon mevcut" : "Telefon bilgisi yok"}</span>
          </div>
        </div>

        <ChevronRight size={16} className="cafe-card-chevron" />
      </button>

      <div className="cafe-card-footer">
        <button
          type="button"
          className="cafe-card-map-button"
          disabled={!hasLocation}
          onClick={() => onSelect(cafe)}
        >
          <MapPin size={14} />

          {hasLocation ? "Haritada göster" : "Konum bilgisi yok"}
        </button>

        {onDetails && (
          <button
            type="button"
            className="cafe-card-detail-button"
            onClick={() => onDetails(cafe)}
          >
            Detaylar
            <ArrowRight size={14} />
          </button>
        )}
      </div>
    </article>
  );
}
