"use client";

import { useEffect, useRef, useState } from "react";

import {
  X,
  Coffee,
  MapPin,
  Phone,
  Star,
  Navigation,
  ExternalLink,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import type { CafeMapItem } from "./CafeMap";
import { useProvince } from "./ProvinceProvider";

interface CafeDetail extends CafeMapItem {
  category?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  googleMapsUrl?: string | null;
}

interface CafeDetailDrawerProps {
  cafe: CafeMapItem;
  onClose: () => void;
  onShowOnMap: (cafe: CafeMapItem) => void;
}

function safeUrl(value?: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export default function CafeDetailDrawer({
  cafe,
  onClose,
  onShowOnMap,
}: CafeDetailDrawerProps) {
  const { province, provinceInfo } = useProvince();

  const dialogRef = useRef<HTMLDialogElement>(null);

  const [detail, setDetail] = useState<CafeDetail>(cafe);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [failedImage, setFailedImage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetail() {
      try {
        const params = new URLSearchParams({
          province,
        });

        const response = await fetch(
          `/api/cafes/${encodeURIComponent(cafe.id)}?${params.toString()}`,
          {
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error("Kafe detayları alınamadı.");
        }

        const data = await response.json();

        const item = data.item ?? data.cafe ?? data.data ?? data;

        if (!item || typeof item !== "object" || Array.isArray(item)) {
          throw new Error("Geçersiz kafe detay verisi.");
        }

        if (!controller.signal.aborted) {
          setDetail({
            ...cafe,
            ...item,
            id: cafe.id,
          });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Bir hata oluştu.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDetail();

    return () => controller.abort();
  }, [cafe, province]);

  const hasLocation =
    typeof detail.lat === "number" &&
    typeof detail.lng === "number" &&
    Number.isFinite(detail.lat) &&
    Number.isFinite(detail.lng) &&
    Math.abs(detail.lat) <= 90 &&
    Math.abs(detail.lng) <= 180;

  const googleMapsUrl =
    safeUrl(detail.googleMapsUrl) ??
    (hasLocation
      ? `https://www.google.com/maps/dir/?api=1&destination=${detail.lat},${detail.lng}`
      : null);

  const phoneNumber =
    typeof detail.phone === "string" ? detail.phone.replace(/[^\d+]/g, "") : "";

  const imageUrl = typeof detail.imageUrl === "string" ? detail.imageUrl : null;

  return (
    <dialog
      ref={dialogRef}
      className="cafe-detail-dialog"
      aria-labelledby="cafe-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="cafe-detail-drawer">
        <header className="drawer-header">
          <div className="drawer-header-title">
            <Coffee size={20} />
            <span>Kafe detayları</span>
          </div>

          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="Detay panelini kapat"
            autoFocus
          >
            <X size={22} />
          </button>
        </header>

        <div className="drawer-content">
          <div className="drawer-image">
            {imageUrl && failedImage !== imageUrl ? (
              <img
                src={imageUrl}
                alt={detail.name}
                onError={() => setFailedImage(imageUrl)}
              />
            ) : (
              <div className="drawer-image-fallback">
                <Coffee size={64} strokeWidth={1.2} />
                <span>Görsel mevcut değil</span>
              </div>
            )}
          </div>

          <section className="drawer-intro">
          <div className="drawer-category">
            <Coffee size={13} />

            {detail.category?.trim()
              ? detail.category.toLocaleUpperCase("tr-TR")
              : loading
                ? "İŞLETME"
                : "MEKAN"}
          </div>

            <h2 id="cafe-detail-title">{detail.name}</h2>

            <div className="drawer-district">
              <MapPin size={16} />

              {[detail.districtName, detail.provinceName || provinceInfo.name]
                .filter(Boolean)
                .join(" / ")}
            </div>

            {loading ? (
              <div className="drawer-loading">
                <LoaderCircle size={16} className="spinner" />
                Detaylar yükleniyor...
              </div>
            ) : typeof detail.rating === "number" &&
              Number.isFinite(detail.rating) ? (
              <div className="drawer-rating">
                <Star size={19} fill="currentColor" />

                <strong>{detail.rating.toLocaleString("tr-TR")}</strong>

                {typeof detail.reviewCount === "number" && (
                  <span>
                    ({detail.reviewCount.toLocaleString("tr-TR")} değerlendirme)
                  </span>
                )}
              </div>
            ) : (
              <div className="drawer-no-rating">Puan bilgisi mevcut değil.</div>
            )}
          </section>

          {error && (
            <div className="drawer-error" role="alert">
              <AlertCircle size={17} />

              <span>{error} Mevcut bilgiler gösteriliyor.</span>
            </div>
          )}

          <section className="drawer-info-section">
            <h3>İletişim ve konum</h3>

            <div className="drawer-info-card">
              <div className="drawer-info-icon">
                <MapPin size={21} />
              </div>

              <div className="drawer-info-text">
                <span>Açık adres</span>

                <strong>{detail.address || "Adres bilgisi yok"}</strong>
              </div>
            </div>

            <div className="drawer-info-card">
              <div className="drawer-info-icon">
                <Phone size={21} />
              </div>

              <div className="drawer-info-text">
                <span>Telefon</span>

                {phoneNumber ? (
                  <a href={`tel:${phoneNumber}`}>{detail.phone}</a>
                ) : (
                  <strong>Telefon bilgisi yok</strong>
                )}
              </div>
            </div>
          </section>

          <div className="drawer-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!hasLocation}
              onClick={() => {
                onShowOnMap(detail);
                onClose();
              }}
            >
              <MapPin size={18} />
              Haritada göster
            </button>

            {googleMapsUrl ? (
              <a
                className="btn btn-primary"
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation size={18} />
                Yol tarifi al
                <ExternalLink size={14} />
              </a>
            ) : (
              <button type="button" className="btn btn-primary" disabled>
                <Navigation size={18} />
                Konum bilgisi yok
              </button>
            )}

            {phoneNumber && (
              <a className="btn btn-secondary" href={`tel:${phoneNumber}`}>
                <Phone size={18} />
                Kafeyi ara
              </a>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
