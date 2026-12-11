"use client";

import { LocateFixed, LoaderCircle, X, AlertCircle } from "lucide-react";

interface NearbyButtonProps {
  active: boolean;
  loading: boolean;
  error: string;
  onLocate: () => void;
  onClear: () => void;
}

export default function NearbyButton({
  active,
  loading,
  error,
  onLocate,
  onClear,
}: NearbyButtonProps) {
  return (
    <div className="nearby-section">
      <div className="nearby-content">
        <div className="nearby-icon">
          <LocateFixed size={22} />
        </div>

        <div className="nearby-description">
          <h3>Yakınımdaki kafeler</h3>

          <p>
            {active
              ? "3 km çevrendeki en yakın kafeler gösteriliyor."
              : "Konumunu kullanarak çevrendeki kafeleri keşfet."}
          </p>
        </div>

        <button
          type="button"
          className={`nearby-button ${active ? "active" : ""}`}
          disabled={loading}
          aria-pressed={active}
          onClick={active ? onClear : onLocate}
        >
          {loading ? (
            <>
              <LoaderCircle size={17} className="spinner" />
              Konum alınıyor...
            </>
          ) : active ? (
            <>
              <X size={17} />
              Konumu temizle
            </>
          ) : (
            <>
              <LocateFixed size={17} />
              Konumumu bul
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="nearby-error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
