"use client";

import dynamic from "next/dynamic";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Coffee,
  MapPin,
  Map,
  Database,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import FilterBar, {
  DEFAULT_FILTERS,
  type CafeFilters,
  type DistrictItem,
} from "../components/FilterBar";

import type { CafeMapItem } from "../components/CafeMap";

import CafeCard from "../components/CafeCard";
import NearbyButton from "../components/NearbyButton";
import CafeDetailDrawer from "../components/CafeDetailDrawer";
import ProvinceSwitcher from "../components/ProvinceSwitcher";

import { useProvince } from "../components/ProvinceProvider";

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

interface UserLocation {
  lat: number;
  lng: number;
}

export default function HomePage() {
  const { province, provinceInfo, provinces, ready, setProvince } =
    useProvince();

  const [activeProvince, setActiveProvince] = useState(province);

  const [cafes, setCafes] = useState<CafeMapItem[]>([]);

  const [selectedCafe, setSelectedCafe] = useState<CafeMapItem | null>(null);

  const [detailCafe, setDetailCafe] = useState<CafeMapItem | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [mobileView, setMobileView] = useState<MobileView>("map");

  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);

  const [nearbyCafes, setNearbyCafes] = useState<CafeMapItem[] | null>(null);

  const [nearbyLoading, setNearbyLoading] = useState(false);

  const [nearbyError, setNearbyError] = useState("");

  const [filters, setFilters] = useState<CafeFilters>({
    ...DEFAULT_FILTERS,
  });

  const [districts, setDistricts] = useState<DistrictItem[]>([]);

  const [districtsLoading, setDistrictsLoading] = useState(true);

  const [districtsError, setDistrictsError] = useState(false);

  const nearbyRequestRef = useRef<AbortController | null>(null);

  /*
   * İl değiştiğinde eski ile ait bütün
   * arayüz state'lerini sıfırla.
   *
   * Ankara ve Adıyaman Gölbaşı çakışmasını
   * da bu şekilde önlüyoruz.
   */

  if (activeProvince !== province) {
    setActiveProvince(province);

    setCafes([]);
    setDistricts([]);

    setFilters({
      ...DEFAULT_FILTERS,
    });

    setSelectedCafe(null);
    setDetailCafe(null);

    setUserLocation(null);
    setNearbyCafes(null);

    setNearbyLoading(false);
    setNearbyError("");

    setLoading(true);
    setError("");

    setDistrictsLoading(true);
    setDistrictsError(false);

    setMobileView("map");
  }

  /*
   * İl değiştiğinde veya sayfadan çıkıldığında
   * devam eden yakınlık isteğini iptal et.
   */

  useEffect(() => {
    return () => {
      nearbyRequestRef.current?.abort();
      nearbyRequestRef.current = null;
    };
  }, [province]);

  /*
   * Seçili ilin ilçelerini yükle.
   */

  useEffect(() => {
    if (!ready) return;

    const controller = new AbortController();

    async function loadDistricts() {
      try {
        const params = new URLSearchParams({
          province,
        });

        const response = await fetch(`/api/districts?${params.toString()}`, {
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
          const sortedDistricts = [...data.districts].sort(
            (a: DistrictItem, b: DistrictItem) =>
              a.name.localeCompare(b.name, "tr-TR"),
          );

          setDistricts(sortedDistricts);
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

    void loadDistricts();

    return () => controller.abort();
  }, [province, ready, retry]);

  /*
   * Seçili ilin işletmelerini yükle.
   */

  useEffect(() => {
    if (!ready) return;

    const controller = new AbortController();

    async function loadCafes() {
      try {
        const params = new URLSearchParams({
          province,
          fields: "minimal",
          limit: "all",
        });

        const response = await fetch(`/api/cafes?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("İşletme verileri alınamadı.");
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

    void loadCafes();

    return () => controller.abort();
  }, [province, ready, retry]);

  /*
   * Arama ve ilçe filtreleri.
   */

  const filteredCafes = useMemo(() => {
    const source = nearbyCafes ?? cafes;

    const query = filters.q.trim().toLocaleLowerCase("tr-TR");

    return source.filter((cafe) => {
      const searchableText = [
        cafe.name,
        cafe.address,
        cafe.districtName,
        cafe.provinceName,
        provinceInfo.name,
      ]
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
  }, [cafes, nearbyCafes, filters, provinceInfo.name]);

  /*
   * Seçili ilçenin harita koordinatları.
   */

  const selectedDistrict = useMemo(
    () =>
      districts.find((district) => district.slug === filters.district) ?? null,
    [districts, filters.district],
  );

  /*
   * Geçerli harita konumu bulunan
   * işletmelerin sayısı.
   */

  const mappedCount = useMemo(
    () =>
      cafes.filter(
        (cafe) =>
          typeof cafe.lat === "number" &&
          typeof cafe.lng === "number" &&
          Number.isFinite(cafe.lat) &&
          Number.isFinite(cafe.lng) &&
          Math.abs(cafe.lat) <= 90 &&
          Math.abs(cafe.lng) <= 180,
      ).length,
    [cafes],
  );

  /*
   * İl değiştirme.
   */

  function handleProvinceChange(nextProvince: typeof province) {
    if (nextProvince === province) return;

    nearbyRequestRef.current?.abort();
    nearbyRequestRef.current = null;

    setProvince(nextProvince);
  }

  /*
   * Filtre değiştirme.
   */

  function handleFiltersChange(nextFilters: CafeFilters) {
    setFilters(nextFilters);
    setSelectedCafe(null);
  }

  /*
   * Başarısız API isteklerini tekrar çalıştır.
   */

  function handleRetry() {
    setLoading(true);
    setError("");

    setDistrictsLoading(true);
    setDistrictsError(false);

    setRetry((previous) => previous + 1);
  }

  /*
   * Kullanıcının konumuna göre
   * seçili ildeki yakın işletmeleri getir.
   */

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

    nearbyRequestRef.current?.abort();

    const controller = new AbortController();

    nearbyRequestRef.current = controller;

    setNearbyLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (controller.signal.aborted) return;

        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          const params = new URLSearchParams({
            province,

            lat: String(lat),
            lng: String(lng),

            radiusKm: "3",
            sort: "distance",
            limit: "30",
            fields: "minimal",
          });

          const response = await fetch(`/api/cafes?${params.toString()}`, {
            signal: controller.signal,
          });

          if (!response.ok) {
            throw new Error("Yakındaki işletmeler alınamadı.");
          }

          const data = await response.json();

          if (!Array.isArray(data.items)) {
            throw new Error("Geçersiz API yanıtı.");
          }

     if (controller.signal.aborted) {
       return;
     }

     if (data.items.length === 0) {
       setUserLocation(null);
       setNearbyCafes(null);
       setSelectedCafe(null);
       setDetailCafe(null);

       setNearbyError(
         `${provinceInfo.name} için konumunuzun 3 km çevresinde işletme bulunamadı.`,
       );

       return;
     }

     setUserLocation({
       lat,
       lng,
     });
          setNearbyCafes(data.items);
          setSelectedCafe(null);
          setDetailCafe(null);

          setFilters((previous) => ({
            ...previous,
            district: "",
          }));

          setMobileView("map");
        } catch (err) {
          if (!controller.signal.aborted) {
            setNearbyError(
              err instanceof Error ? err.message : "Bir hata oluştu.",
            );
          }
        } finally {
          if (!controller.signal.aborted) {
            setNearbyLoading(false);
          }

          if (nearbyRequestRef.current === controller) {
            nearbyRequestRef.current = null;
          }
        }
      },

      (geoError) => {
        if (controller.signal.aborted) return;

        switch (geoError.code) {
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

        if (nearbyRequestRef.current === controller) {
          nearbyRequestRef.current = null;
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  }

  /*
   * Yakındaki işletmeler modundan çık.
   */

  function handleClearLocation() {
    nearbyRequestRef.current?.abort();
    nearbyRequestRef.current = null;

    setUserLocation(null);
    setNearbyCafes(null);

    setNearbyError("");
    setNearbyLoading(false);

    setSelectedCafe(null);
    setDetailCafe(null);
  }

  const isLoading = loading || !ready;

  const provinceName = provinceInfo.name;

  return (
    <main className="directory-page">
      {/* HERO */}

      <section className="directory-hero">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <Coffee size={14} />
            ANTIKOR {provinceName.toLocaleUpperCase("tr-TR")}
          </div>

          <h1>
            {province === "ankara"
              ? "Ankara'nın mekânlarını keşfet."
              : "Adıyaman'ın mekânlarını keşfet."}
          </h1>

          <p>
            {provinceName} genelindeki kafeleri ve işletmeleri keşfet, harita
            üzerinden konumlarını incele.
          </p>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="stat-icon">
              <Coffee size={21} />
            </div>

            <div>
              <strong>
                {isLoading || error
                  ? "—"
                  : cafes.length.toLocaleString("tr-TR")}
              </strong>

              <span>Listelenen işletme</span>
            </div>
          </div>

          <div className="hero-stat">
            <div className="stat-icon">
              <MapPin size={21} />
            </div>

            <div>
              <strong>
                {isLoading || error ? "—" : mappedCount.toLocaleString("tr-TR")}
              </strong>

              <span>Harita konumu</span>
            </div>
          </div>
        </div>
      </section>

      {/* İL SEÇİCİ */}

      <ProvinceSwitcher
        province={province}
        provinces={provinces}
        onChange={handleProvinceChange}
      />

      {/* FİLTRELER */}

      <FilterBar
        filters={filters}
        districts={districts}
        resultCount={filteredCafes.length}
        totalCount={(nearbyCafes ?? cafes).length}
        districtsLoading={districtsLoading || !ready}
        districtsError={districtsError}
        onChange={handleFiltersChange}
      />

      {/* YAKINDAKİ İŞLETMELER */}

      <NearbyButton
        active={userLocation !== null}
        loading={nearbyLoading}
        error={nearbyError}
        onLocate={handleLocate}
        onClear={handleClearLocation}
      />

      {/* MOBİL GÖRÜNÜM */}

      <MobileViewToggle
        view={mobileView}
        resultCount={filteredCafes.length}
        onChange={setMobileView}
      />

      {/* ANA ÇALIŞMA ALANI */}

      <section className={`directory-workspace mobile-view-${mobileView}`}>
        {/* SOL İŞLETME LİSTESİ */}

        <aside className="cafe-sidebar">
          <div className="sidebar-header">
            <div>
              <h2>İşletmeler</h2>

              <p>
                {isLoading
                  ? "Yükleniyor..."
                  : error
                    ? "Veriler alınamadı"
                    : `${filteredCafes.length.toLocaleString("tr-TR")} sonuç`}
              </p>
            </div>

            <Coffee size={22} />
          </div>

          <div className="sidebar-results">
            {isLoading ? (
              <div className="directory-state">
                <LoaderCircle size={30} className="spinner" />

                <h3>{provinceName} verileri yükleniyor</h3>

                <p>İşletme ve konum bilgileri hazırlanıyor.</p>
              </div>
            ) : error ? (
              <div className="directory-state">
                <AlertCircle size={32} />

                <h3>Bir hata oluştu</h3>

                <p>{error}</p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleRetry}
                >
                  <RefreshCw size={16} />
                  Tekrar dene
                </button>
              </div>
            ) : cafes.length === 0 ? (
              <div className="directory-state">
                <Database size={32} />

                <h3>{provinceName} verileri henüz mevcut değil</h3>

                <p>
                  {provinceName} için işletme verileri henüz mevcut değil.
                  Veriler toplandığında burada otomatik olarak görüntülenecek.
                </p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleRetry}
                >
                  <RefreshCw size={16} />
                  Verileri yenile
                </button>
              </div>
            ) : filteredCafes.length === 0 ? (
              <div className="directory-state">
                <Coffee size={32} />

                <h3>Sonuç bulunamadı</h3>

                <p>
                  {nearbyCafes !== null
                    ? `${provinceName} için yakınlık ve filtre kriterlerine uygun işletme bulunamadı.`
                    : "Arama kriterlerine uygun işletme bulunamadı."}
                </p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (nearbyCafes !== null) {
                      handleClearLocation();
                    }

                    handleFiltersChange({
                      ...DEFAULT_FILTERS,
                    });
                  }}
                >
                  Filtreleri temizle
                </button>
              </div>
            ) : (
              filteredCafes.map((cafe) => (
                <CafeCard
                  key={`${province}-${cafe.id}`}
                  cafe={cafe}
                  selected={selectedCafe?.id === cafe.id}
                  onSelect={(item) => {
                    setSelectedCafe({
                      ...item,
                    });

                    setMobileView("map");
                  }}
                />
              ))
            )}
          </div>
        </aside>

        {/* HARİTA */}

        <section className="map-panel">
          <div className="map-panel-header">
            <div className="map-panel-title">
              <Map size={19} />

              <span>{provinceName} İşletme Haritası</span>
            </div>

            <span className="map-status">OpenStreetMap</span>
          </div>

          <div className="map-panel-content">
            <CafeMap
              cafes={filteredCafes}
              selectedCafe={selectedCafe}
              provinceName={provinceName}
              provinceCenter={provinceInfo.center}
              districtCenter={selectedDistrict?.center ?? null}
              userLocation={userLocation}
              onCafeSelect={(cafe) => {
                setSelectedCafe(cafe);
                setDetailCafe(cafe);
              }}
            />
          </div>
        </section>
      </section>

      {/* İŞLETME DETAY PANELİ */}

      {detailCafe && (
        <CafeDetailDrawer
          key={`${province}-${detailCafe.id}`}
          cafe={detailCafe}
          onClose={() => {
            setDetailCafe(null);
          }}
          onShowOnMap={(cafe) => {
            setSelectedCafe({
              ...cafe,
            });

            setMobileView("map");
          }}
        />
      )}
    </main>
  );
}
