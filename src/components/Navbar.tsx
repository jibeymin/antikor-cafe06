"use client";

import Link from "next/link";

import { Code2, ExternalLink } from "lucide-react";

import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import { useProvince } from "./ProvinceProvider";

export default function Navbar() {
  const { province, provinceInfo } = useProvince();

  const homeHref = province === "ankara" ? "/" : `/?province=${province}`;

  return (
    <header className="app-navbar">
      <div className="navbar-inner">
        <Link href={homeHref} className="navbar-brand">
          <BrandLogo />

          <div className="brand-content">
            <span className="brand-title">
              ANTIKOR CAFE
              <span
                className="brand-number"
                aria-label={`${provinceInfo.name} plaka kodu`}
              >
                {provinceInfo.plateCode}
              </span>
            </span>

            <span className="brand-subtitle">
              {provinceInfo.name} İşletme & Kafe Rehberi
            </span>
          </div>
        </Link>

        <div className="navbar-actions">
          <a
            href="/api/health"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary navbar-api"
            aria-label="API durumunu görüntüle"
          >
            <Code2 size={17} />

            <span>API</span>

            <ExternalLink size={13} />
          </a>

          <div className="navbar-divider" />

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
