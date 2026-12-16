import type { ProvinceInfo, ProvinceSlug } from "@/types/cafe";

export type { ProvinceSlug };

export type ProvinceOption = Pick<
  ProvinceInfo,
  "slug" | "name" | "plateCode" | "center"
>;

export const DEFAULT_PROVINCE: ProvinceSlug = "ankara";

export const PROVINCES: Record<ProvinceSlug, ProvinceOption> = {
  ankara: {
    slug: "ankara",
    name: "Ankara",
    plateCode: "06",
    center: {
      lat: 39.92077,
      lng: 32.85411,
    },
  },

  adiyaman: {
    slug: "adiyaman",
    name: "Adıyaman",
    plateCode: "02",
    center: {
      lat: 37.7648,
      lng: 38.2786,
    },
  },
};

export const PROVINCE_OPTIONS: readonly ProvinceOption[] =
  Object.values(PROVINCES);

export function isProvinceSlug(value: unknown): value is ProvinceSlug {
  return value === "ankara" || value === "adiyaman";
}

export function resolveProvince(value: unknown): ProvinceSlug {
  return isProvinceSlug(value) ? value : DEFAULT_PROVINCE;
}

export function getProvince(slug: ProvinceSlug): ProvinceOption {
  return PROVINCES[slug];
}
