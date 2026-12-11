import { readScrapeMeta } from '@/lib/cafes';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const meta = await readScrapeMeta();

  return (
    <main
      style={{
        maxWidth: '960px',
        margin: '0 auto',
        padding: '48px 20px',
        display: 'grid',
        gap: '24px',
      }}
    >
      <header
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--btn-radius)',
          padding: '24px',
        }}
      >
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          ANTIKOR-CAFE-06 BACKEND HAZIR (FRONTEND TASARIMI: BEYZA)
        </p>
        <h1 style={{ fontSize: '28px', marginTop: '6px' }}>
          Ankara Kafeler Veri &amp; OSM API
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
          Ankara&apos;nın 25 ilçesi için aylık GitHub Actions + Playwright
          botundan beslenen JSON API katmanı.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '20px',
          }}
        >
          <a className="btn btn-primary" href="/api/cafes?limit=20">
            /api/cafes Örneği
          </a>
          <a className="btn btn-secondary" href="/api/districts">
            /api/districts (25 İlçe)
          </a>
          <a className="btn btn-secondary" href="/api/health">
            /api/health
          </a>
        </div>
      </header>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
        }}
      >
        <div
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--btn-radius)',
            padding: '16px',
          }}
        >
          <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Toplam Kafe
          </div>
          <div style={{ fontSize: '26px', fontWeight: 700, marginTop: '4px' }}>
            {meta.totalCafes}
          </div>
        </div>

        <div
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--btn-radius)',
            padding: '16px',
          }}
        >
          <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Tamamlanan İlçe
          </div>
          <div style={{ fontSize: '26px', fontWeight: 700, marginTop: '4px' }}>
            {meta.districtsCompleted} / {meta.districtsTotal}
          </div>
        </div>

        <div
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--surface-border)',
            borderRadius: 'var(--btn-radius)',
            padding: '16px',
          }}
        >
          <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Son Güncelleme
          </div>
          <div style={{ fontSize: '15px', fontWeight: 600, marginTop: '8px' }}>
            {meta.generatedAt
              ? new Date(meta.generatedAt).toLocaleString('tr-TR')
              : 'Henüz bot çalıştırılmadı'}
          </div>
        </div>
      </section>

      <section
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--surface-border)',
          borderRadius: 'var(--btn-radius)',
          padding: '24px',
        }}
      >
        <h2 style={{ fontSize: '18px', marginBottom: '12px' }}>
          Ankara Cepte &amp; OSM Frontend Endpointleri
        </h2>
        <ul
          style={{
            listStyle: 'none',
            display: 'grid',
            gap: '8px',
            color: 'var(--text-muted)',
            fontSize: '14px',
          }}
        >
          <li>
            <code>GET /api/cafes</code> — Arama (<code>q</code>), ilçe (
            <code>district</code>), yakındaki kafeler (
            <code>lat,lng,radiusKm</code>), harita alanı (<code>bbox</code>),
            OSM pin modu (<code>fields=minimal</code>), sayfalama (
            <code>page,limit</code> veya <code>limit=all</code>)
          </li>
          <li>
            <code>GET /api/cafes/[id]</code> — Tekil kafe detayı
          </li>
          <li>
            <code>GET /api/districts</code> — 25 ilçenin istatistikleri ve
            merkez koordinatları
          </li>
          <li>
            <code>GET /api/districts/[slug]</code> — Tek ilçenin tüm kafe
            listesi
          </li>
          <li>
            <code>GET /api/meta</code> — Senkronizasyon versiyonu ve özet
          </li>
        </ul>
      </section>
    </main>
  );
}
