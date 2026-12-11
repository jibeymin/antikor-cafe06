"use client";

import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet.markercluster";

export interface CafeMapItem {
  id: string;
  name: string;
  districtSlug: string;
  districtName: string;
  imageUrl: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
}

interface CafeMapProps {
  cafes: CafeMapItem[];
  selectedCafe?: CafeMapItem | null;
  onCafeSelect: (cafe: CafeMapItem) => void;

  districtCenter?: {
    lat: number;
    lng: number;
  } | null;

  userLocation?: {
    lat: number;
    lng: number;
  } | null;
}

const ANKARA_CENTER: L.LatLngTuple = [39.92077, 32.85411];

export function hasValidLocation(
  cafe: CafeMapItem,
): cafe is CafeMapItem & { lat: number; lng: number } {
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

  useEffect(() => {
    if (!mapRef.current || !selectedCafe || !hasValidLocation(selectedCafe)) {
      return;
    }

    mapRef.current.flyTo([selectedCafe.lat, selectedCafe.lng], 17, {
      duration: 0.8,
    });
  }, [selectedCafe]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    if (
      districtCenter &&
      Number.isFinite(districtCenter.lat) &&
      Number.isFinite(districtCenter.lng) &&
      Math.abs(districtCenter.lat) <= 90 &&
      Math.abs(districtCenter.lng) <= 180
    ) {
      map.flyTo([districtCenter.lat, districtCenter.lng], 13, {
        duration: 0.8,
      });
    } else {
      map.flyTo(ANKARA_CENTER, 11, {
        duration: 0.8,
      });
    }
  }, [districtCenter]);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !userLocation) return;

    const { lat, lng } = userLocation;

    const position: L.LatLngTuple = [lat, lng];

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

    map.flyTo(position, 13, {
      duration: 0.8,
    });

    return () => {
      radius.remove();
      marker.remove();
    };
  }, [userLocation]);

  return (
    <div
      ref={containerRef}
      className="cafe-map"
      aria-label="Ankara kafe haritası"
    />
  );
}
