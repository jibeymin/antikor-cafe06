import type { Metadata } from "next";

import { ThemeProvider } from "../components/ThemeProvider";
import Navbar from "../components/Navbar";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Antikor Cafe 06 | Ankara Kafe Rehberi",
  description:
    "Ankara genelindeki kafeleri keşfet, ilçelere göre filtrele ve OpenStreetMap üzerinden konumlarını incele.",
  applicationName: "Antikor Cafe 06",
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
          <Navbar />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
