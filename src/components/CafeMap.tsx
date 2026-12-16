"use client";

import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet.markercluster";

import { PROVINCES } from "@/config/provinces";

export interface CafeMapItem {
  id: string;
  name: string;
  provinceSlug?: string;
  provinceName?: string;
  districtSlug: string;
  districtName: string;
  imageUrl: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
}

interface MapCenter {
  lat: number;
  lng: number;
}

interface CafeMapProps {
  cafes: CafeMapItem[];

  selectedCafe?: CafeMapItem | null;

  onCafeSelect: (cafe: CafeMapItem) => void;

  provinceName?: string;

  provinceCenter?: MapCenter | null;

  districtCenter?: MapCenter | null;

  userLocation?: MapCenter | null;
}

const ANKARA_CENTER: L.LatLngTuple = [
  PROVINCES.ankara.center.lat,
  PROVINCES.ankara.center.lng,
];

function isValidCenter(center?: MapCenter | null): center is MapCenter {
  return Boolean(
    center &&
    Number.isFinite(center.lat) &&
    Number.isFinite(center.lng) &&
    Math.abs(center.lat) <= 90 &&
    Math.abs(center.lng) <= 180,
  );
}

export function hasValidLocation(cafe: CafeMapItem): cafe is CafeMapItem & {
  lat: number;
  lng: number;
} {
  return (
    typeof cafe.lat === "number" &&
    typeof cafe.lng === "number" &&
    Number.isFinite(cafe.lat) &&
    Number.isFinite(cafe.lng) &&
    Math.abs(cafe.lat) <= 90 &&
    Math.abs(cafe.lng) <= 180
  );
}

const cafeIcon = L.divIcon({
  className: "cafe-map-marker",

  html: `
    <div class="cafe-pin">
      <svg xmlns="http://www.w3.org/2000/svg"
        width="18" height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round">
        <path d="M10 2v2"/>
        <path d="M14 2v2"/>
        <path d="M6 2v2"/>
        <path d="M3 22h18"/>
        <path d="M3 8h16v5a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z"/>
        <path d="M19 9h1a3 3 0 0 1 0 6h-1"/>
      </svg>
    </div>
  `,

  iconSize: [34, 34],
  iconAnchor: [17, 17],
  tooltipAnchor: [0, -17],
});

export default function CafeMap({
  cafes,
  selectedCafe,
  onCafeSelect,
  provinceName = "Ankara",
  provinceCenter,
  districtCenter,
  userLocation,
}: CafeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const mapRef = useRef<L.Map | null>(null);

  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);

  const onSelectRef = useRef(onCafeSelect);

  useEffect(() => {
    onSelectRef.current = onCafeSelect;
  }, [onCafeSelect]);

  // Haritayı oluştur
  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      center: ANKARA_CENTER,
      zoom: 11,
      minZoom: 6,
      maxZoom: 19,
      zoomControl: false,
    });

    L.control
      .zoom({
        position: "topright",
      })
      .addTo(map);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',

      maxZoom: 19,
    }).addTo(map);

    const leaflet = (window as Window & { L: typeof L }).L;

    const cluster = new leaflet.MarkerClusterGroup({
      chunkedLoading: false,

      showCoverageOnHover: false,

      maxClusterRadius: 55,

      spiderfyOnMaxZoom: true,

      removeOutsideVisibleBounds: true,

      iconCreateFunction: (group) => {
        const count = group.getChildCount();

        const size = count < 10 ? 38 : count < 100 ? 44 : 52;

        return L.divIcon({
          html: `<span>${count}</span>`,

          className: "cafe-cluster",

          iconSize: L.point(size, size),
        });
      },
    });

    cluster.addTo(map);

    mapRef.current = map;
    clusterRef.current = cluster;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();

      map.remove();

      mapRef.current = null;
      clusterRef.current = null;
    };
  }, []);

  // İşletme marker'larını güncelle
  useEffect(() => {
    const cluster = clusterRef.current;

    if (!cluster) return;

    cluster.clearLayers();

    const markers = cafes.filter(hasValidLocation).map((cafe) => {
      const marker = L.marker([cafe.lat, cafe.lng], {
        icon: cafeIcon,
        title: cafe.name,
      });

      const tooltip = document.createElement("span");

      tooltip.textContent = cafe.name;

      marker.bindTooltip(tooltip, {
        direction: "top",
        opacity: 1,
      });

      marker.on("click", () => {
        onSelectRef.current(cafe);
      });

      return marker;
    });

    cluster.addLayers(markers);
  }, [cafes]);

  const provinceLat = provinceCenter?.lat;
  const provinceLng = provinceCenter?.lng;

  const districtLat = districtCenter?.lat;
  const districtLng = districtCenter?.lng;

  const userLat = userLocation?.lat;
  const userLng = userLocation?.lng;

  // Haritanın odak noktasını belirle
  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    function moveTo(center: L.LatLngTuple, zoom: number) {
      map!.stop();

      if (reducedMotion) {
        map!.setView(center, zoom, {
          animate: false,
        });
      } else {
        map!.flyTo(center, zoom, {
          duration: 0.9,
        });
      }
    }

    // 1. Seçili işletme
    if (selectedCafe && hasValidLocation(selectedCafe)) {
      moveTo([selectedCafe.lat, selectedCafe.lng], 17);

      return;
    }

    // 2. Kullanıcı konumu
    if (
      typeof userLat === "number" &&
      typeof userLng === "number" &&
      isValidCenter({
        lat: userLat,
        lng: userLng,
      })
    ) {
      moveTo([userLat, userLng], 13);

      return;
    }
    // 2. Seçili ilçe
    if (
      typeof districtLat === "number" &&
      typeof districtLng === "number" &&
      isValidCenter({
        lat: districtLat,
        lng: districtLng,
      })
    ) {
      moveTo([districtLat, districtLng], 13);

      return;
    }

    // 3. Kullanıcı konumu
    if (
      typeof userLat === "number" &&
      typeof userLng === "number" &&
      isValidCenter({
        lat: userLat,
        lng: userLng,
      })
    ) {
      moveTo([userLat, userLng], 13);

      return;
    }
    // 3. Seçili ilçe
    if (
      typeof districtLat === "number" &&
      typeof districtLng === "number" &&
      isValidCenter({
        lat: districtLat,
        lng: districtLng,
      })
    ) {
      moveTo([districtLat, districtLng], 13);

      return;
    }

    // 4. Seçili il
    if (
      typeof provinceLat === "number" &&
      typeof provinceLng === "number" &&
      isValidCenter({
        lat: provinceLat,
        lng: provinceLng,
      })
    ) {
      moveTo([provinceLat, provinceLng], 11);

      return;
    }

    // 5. Varsayılan Ankara
    moveTo(ANKARA_CENTER, 11);
  }, [
    selectedCafe,
    provinceLat,
    provinceLng,
    districtLat,
    districtLng,
    userLat,
    userLng,
  ]);

  // Kullanıcı konumu ve 3 km yarıçapı
  useEffect(() => {
    const map = mapRef.current;

    if (
      !map ||
      typeof userLat !== "number" ||
      typeof userLng !== "number" ||
      !isValidCenter({
        lat: userLat,
        lng: userLng,
      })
    ) {
      return;
    }

    const position: L.LatLngTuple = [userLat, userLng];

    const radius = L.circle(position, {
      radius: 3000,

      color: "#3B82F6",

      weight: 2,

      fillColor: "#3B82F6",

      fillOpacity: 0.1,

      dashArray: "6 6",

      interactive: false,
    }).addTo(map);

    const marker = L.circleMarker(position, {
      radius: 9,

      color: "#FFFFFF",

      weight: 3,

      fillColor: "#3B82F6",

      fillOpacity: 1,
    }).addTo(map);

    marker.bindTooltip("Konumunuz", {
      direction: "top",

      offset: [0, -10],
    });

    return () => {
      radius.remove();
      marker.remove();
    };
  }, [userLat, userLng]);

  return (
    <div
      ref={containerRef}
      className="cafe-map"
      aria-label={`${provinceName} işletme ve kafe haritası`}
    />
  );
}
