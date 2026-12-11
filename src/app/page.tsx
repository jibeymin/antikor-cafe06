"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import FilterBar, {
  DEFAULT_FILTERS,
  type CafeFilters,
  type DistrictItem,
} from "../components/FilterBar";
import {
  Coffee,
  MapPin,
  Map,
  Database,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import type { CafeMapItem } from "../components/CafeMap";
import CafeCard from "../components/CafeCard";
import NearbyButton from "../components/NearbyButton";
import CafeDetailDrawer from "../components/CafeDetailDrawer";
import MobileViewToggle, {
  type MobileView,
} from "../components/MobileViewToggle";

const CafeMap = dynamic(() => import("../components/CafeMap"), {
  ssr: false,
  loading: () => (
    <div className="map-loading">
      <LoaderCircle className="spinner" size={30} />
      <span>Harita yükleniyor...</span>
    </div>
  ),
});

export default function HomePage() {
  const [cafes, setCafes] = useState<CafeMapItem[]>([]);

  const [selectedCafe, setSelectedCafe] = useState<CafeMapItem | null>(null);
  const [detailCafe, setDetailCafe] = useState<CafeMapItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [mobileView, setMobileView] = useState<MobileView>("map");
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [nearbyCafes, setNearbyCafes] = useState<CafeMapItem[] | null>(null);

  const [nearbyLoading, setNearbyLoading] = useState(false);

  const [nearbyError, setNearbyError] = useState("");
  const [filters, setFilters] = useState<CafeFilters>(DEFAULT_FILTERS);

  const [districts, setDistricts] = useState<DistrictItem[]>([]);

  const [districtsLoading, setDistrictsLoading] = useState(true);

  const [districtsError, setDistrictsError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDistricts() {
      try {
        const response = await fetch("/api/districts", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("İlçeler alınamadı.");
        }

        const data = await response.json();

        if (!Array.isArray(data.districts)) {
          throw new Error("Geçersiz ilçe verisi.");
        }

        if (!controller.signal.aborted) {
          setDistricts(
            [...data.districts].sort((a: DistrictItem, b: DistrictItem) =>
              a.name.localeCompare(b.name, "tr"),
            ),
          );

          setDistrictsError(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setDistrictsError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setDistrictsLoading(false);
        }
      }
    }

    loadDistricts();

    return () => controller.abort();
  }, []);

  const filteredCafes = useMemo(() => {
    const source = nearbyCafes ?? cafes;

    const query = filters.q.trim().toLocaleLowerCase("tr-TR");

    return source.filter((cafe) => {
      const searchableText = [cafe.name, cafe.address, cafe.districtName]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("tr-TR");

      const matchesQuery = !query || searchableText.includes(query);

      const matchesDistrict =
        !filters.district || cafe.districtSlug === filters.district;

      const matchesPhone = !filters.hasPhone || Boolean(cafe.phone?.trim());

      const matchesImage = !filters.hasImage || Boolean(cafe.imageUrl?.trim());

      return matchesQuery && matchesDistrict && matchesPhone && matchesImage;
    });
  }, [cafes, nearbyCafes, filters]);

  const selectedDistrict = useMemo(
    () =>
      districts.find((district) => district.slug === filters.district) ?? null,
    [districts, filters.district],
  );

  function handleFiltersChange(nextFilters: CafeFilters) {
    setFilters(nextFilters);
    setSelectedCafe(null);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadCafes() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/cafes?fields=minimal&limit=all", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Kafe verileri alınamadı.");
        }

        const data = await response.json();

        if (!Array.isArray(data.items)) {
          throw new Error("Geçersiz API yanıtı.");
        }

        if (!controller.signal.aborted) {
          setCafes(data.items);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCafes();

    return () => controller.abort();
  }, [retry]);

  const mappedCount = cafes.filter(
    (cafe) =>
      typeof cafe.lat === "number" &&
      typeof cafe.lng === "number" &&
      Number.isFinite(cafe.lat) &&
      Number.isFinite(cafe.lng) &&
      Math.abs(cafe.lat) <= 90 &&
      Math.abs(cafe.lng) <= 180,
  ).length;

  function handleLocate() {
    setNearbyError("");

    if (!navigator.geolocation) {
      setNearbyError("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }

    if (!window.isSecureContext) {
      setNearbyError("Konum özelliği güvenli bağlantı gerektiriyor.");
      return;
    }

    setNearbyLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const params = new URLSearchParams({
            lat: String(lat),
            lng: String(lng),
            radiusKm: "3",
            sort: "distance",
            limit: "30",
            fields: "minimal",
          });

          const response = await fetch(`/api/cafes?${params.toString()}`);

          if (!response.ok) {
            throw new Error("Yakındaki kafeler alınamadı.");
          }

          const data = await response.json();

          if (!Array.isArray(data.items)) {
            throw new Error("Geçersiz API yanıtı.");
          }

          setUserLocation({ lat, lng });
          setNearbyCafes(data.items);
          setSelectedCafe(null);

          setFilters((previous) => ({
            ...previous,
            district: "",
          }));
        } catch (error) {
          setNearbyError(
            error instanceof Error ? error.message : "Bir hata oluştu.",
          );
        } finally {
          setNearbyLoading(false);
        }
      },

      (error) => {
        switch (error.code) {
          case 1:
            setNearbyError(
              "Konum izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz.",
            );
            break;

          case 2:
            setNearbyError("Konumunuz belirlenemedi.");
            break;

          case 3:
            setNearbyError("Konum isteği zaman aşımına uğradı.");
            break;

          default:
            setNearbyError("Konum alınırken bir hata oluştu.");
        }

        setNearbyLoading(false);
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  }

  function handleClearLocation() {
    setUserLocation(null);
    setNearbyCafes(null);
    setNearbyError("");
    setSelectedCafe(null);
  }

  return (
    <main className="directory-page">
      <section className="directory-hero">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <Coffee size={14} />
            ANTIKOR ANKARA
          </div>

          <h1>Ankara'nın kafelerini keşfet.</h1>

          <p>
            Şehrin kahve noktalarını keşfet, harita üzerinden konumlarını
            incele.
          </p>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="stat-icon">
              <Coffee size={21} />
            </div>

            <div>
              <strong>
                {loading || error ? "—" : cafes.length.toLocaleString("tr-TR")}
              </strong>
              <span>Toplam kafe</span>
            </div>
          </div>

          <div className="hero-stat">
            <div className="stat-icon">
              <MapPin size={21} />
            </div>

            <div>
              <strong>
                {loading || error ? "—" : mappedCount.toLocaleString("tr-TR")}
              </strong>
              <span>Harita konumu</span>
            </div>
          </div>
        </div>
      </section>
      <FilterBar
        filters={filters}
        districts={districts}
        resultCount={filteredCafes.length}
        totalCount={(nearbyCafes ?? cafes).length}
        districtsLoading={districtsLoading}
        districtsError={districtsError}
        onChange={handleFiltersChange}
      />
      <NearbyButton
        active={userLocation !== null}
        loading={nearbyLoading}
        error={nearbyError}
        onLocate={handleLocate}
        onClear={handleClearLocation}
      />
      <MobileViewToggle
        view={mobileView}
        resultCount={filteredCafes.length}
        onChange={setMobileView}
      />

      <section className={`directory-workspace mobile-view-${mobileView}`}>
        <aside className="cafe-sidebar">
          <div className="sidebar-header">
            <div>
              <h2>Kafeler</h2>

              <p>
                {loading
                  ? "Yükleniyor..."
                  : error
                    ? "Veriler alınamadı"
                    : `${filteredCafes.length.toLocaleString("tr-TR")} sonuç`}
              </p>
            </div>

            <Coffee size={22} />
          </div>

          <div className="sidebar-results">
            {loading ? (
              <div className="directory-state">
                <LoaderCircle size={30} className="spinner" />
                <h3>Kafeler yükleniyor</h3>
                <p>Veriler hazırlanıyor.</p>
              </div>
            ) : error ? (
              <div className="directory-state">
                <AlertCircle size={32} />
                <h3>Bir hata oluştu</h3>
                <p>{error}</p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRetry((n) => n + 1)}
                >
                  <RefreshCw size={16} />
                  Tekrar dene
                </button>
              </div>
            ) : cafes.length === 0 ? (
              <div className="directory-state">
                <Database size={32} />
                <h3>Henüz kafe verisi yok</h3>
                <p>Veriler eklendiğinde burada görüntülenecek.</p>
              </div>
            ) : filteredCafes.length === 0 ? (
              <div className="directory-state">
                <Coffee size={32} />

                <h3>Sonuç bulunamadı</h3>

                <p>Arama kriterlerine uygun kafe bulunamadı.</p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleFiltersChange(DEFAULT_FILTERS)}
                >
                  Filtreleri temizle
                </button>
              </div>
            ) : (
              filteredCafes.map((cafe) => (
                <CafeCard
                  key={cafe.id}
                  cafe={cafe}
                  selected={selectedCafe?.id === cafe.id}
                  onSelect={(cafe) => {
                    setSelectedCafe({ ...cafe });
                    setMobileView("map");
                  }}
                />
              ))
            )}
          </div>
        </aside>

        <section className="map-panel">
          <div className="map-panel-header">
            <div className="map-panel-title">
              <Map size={19} />
              <span>Ankara Kafe Haritası</span>
            </div>

            <span className="map-status">OpenStreetMap</span>
          </div>

          <div className="map-panel-content">
            <CafeMap
              cafes={filteredCafes}
              selectedCafe={selectedCafe}
              onCafeSelect={(cafe) => {
                setSelectedCafe(cafe);
                setDetailCafe(cafe);
              }}
              districtCenter={selectedDistrict?.center ?? null}
              userLocation={userLocation}
            />
          </div>
        </section>
      </section>

      {detailCafe && (
        <CafeDetailDrawer
          key={detailCafe.id}
          cafe={detailCafe}
          onClose={() => setDetailCafe(null)}
          onShowOnMap={(cafe) => {
            setSelectedCafe({ ...cafe });
            setMobileView("map");
          }}
        />
      )}
    </main>
  );
}
