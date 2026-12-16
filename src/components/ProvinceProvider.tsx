"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_PROVINCE,
  PROVINCE_OPTIONS,
  getProvince,
  resolveProvince,
  type ProvinceSlug,
  type ProvinceOption,
} from "@/config/provinces";

import type { ProvinceInfo } from "@/types/cafe";

interface ProvinceContextValue {
  province: ProvinceSlug;
  provinceInfo: ProvinceOption;
  provinceStats: ProvinceInfo | null;
  provinces: readonly ProvinceOption[];
  ready: boolean;
  setProvince: (province: ProvinceSlug) => void;
}

const ProvinceContext = createContext<ProvinceContextValue | null>(null);

function readProvinceFromUrl(): ProvinceSlug {
  const params = new URLSearchParams(window.location.search);

  return resolveProvince(params.get("province") ?? params.get("il"));
}

export function ProvinceProvider({ children }: { children: ReactNode }) {
  const [province, setProvinceState] = useState<ProvinceSlug>(DEFAULT_PROVINCE);

  const [ready, setReady] = useState(false);

  const [apiProvinces, setApiProvinces] = useState<ProvinceInfo[]>([]);

  useEffect(() => {
    function syncFromUrl() {
      setProvinceState(readProvinceFromUrl());
    }

    syncFromUrl();
    setReady(true);

    window.addEventListener("popstate", syncFromUrl);

    return () => {
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProvinces() {
      try {
        const response = await fetch("/api/provinces", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("İl bilgileri alınamadı.");
        }

        const data = await response.json();

        if (!controller.signal.aborted && Array.isArray(data.provinces)) {
          setApiProvinces(data.provinces);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.warn(
            "İl bilgileri alınamadı. Varsayılan konfigürasyon kullanılıyor.",
            error,
          );
        }
      }
    }

    loadProvinces();

    return () => controller.abort();
  }, []);

  const setProvince = useCallback((nextProvince: ProvinceSlug) => {
    const normalizedProvince = resolveProvince(nextProvince);

    const url = new URL(window.location.href);

    url.searchParams.delete("il");

    if (normalizedProvince === DEFAULT_PROVINCE) {
      url.searchParams.delete("province");
    } else {
      url.searchParams.set("province", normalizedProvince);
    }

    if (url.href !== window.location.href) {
      window.history.pushState(null, "", url.toString());
    }

    setProvinceState(normalizedProvince);
  }, []);

  const provinces = useMemo<readonly ProvinceOption[]>(
    () =>
      PROVINCE_OPTIONS.map(
        (item) =>
          apiProvinces.find((apiItem) => apiItem.slug === item.slug) ?? item,
      ),
    [apiProvinces],
  );

  const provinceStats = useMemo(
    () => apiProvinces.find((item) => item.slug === province) ?? null,
    [apiProvinces, province],
  );

  const provinceInfo = useMemo(
    () => provinceStats ?? getProvince(province),
    [provinceStats, province],
  );

  const value = useMemo<ProvinceContextValue>(
    () => ({
      province,
      provinceInfo,
      provinceStats,
      provinces,
      ready,
      setProvince,
    }),
    [province, provinceInfo, provinceStats, provinces, ready, setProvince],
  );

  return (
    <ProvinceContext.Provider value={value}>
      {children}
    </ProvinceContext.Provider>
  );
}

export function useProvince() {
  const context = useContext(ProvinceContext);

  if (!context) {
    throw new Error(
      "useProvince, ProvinceProvider içerisinde kullanılmalıdır.",
    );
  }

  return context;
}
