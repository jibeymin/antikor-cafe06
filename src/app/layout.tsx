import type { Metadata } from "next";

import { ThemeProvider } from "../components/ThemeProvider";
import { ProvinceProvider } from "../components/ProvinceProvider";
import Navbar from "../components/Navbar";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

import "./globals.css";

export const metadata: Metadata = {
  title: "Antikor Cafe | Ankara ve Adıyaman İşletme Rehberi",

  description:
    "Ankara ve Adıyaman genelindeki kafeleri ve işletmeleri keşfet, ilçelere göre filtrele ve OpenStreetMap üzerinden konumlarını incele.",

  applicationName: "Antikor Cafe",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" data-theme="dark" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeProvider>
          <ProvinceProvider>
            <Navbar />

            {children}
          </ProvinceProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
