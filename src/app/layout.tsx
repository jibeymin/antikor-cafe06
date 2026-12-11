import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Antikor Cafe 06 — Ankara Kafeler Veri & Harita Servisi',
  description:
    'Ankara genelindeki tüm kafelerin aylık güncellenen OpenStreetMap uyumlu veri ve API servisi.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
