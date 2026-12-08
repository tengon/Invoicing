import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { PrintButton } from '../../invoice/[id]/PrintButton';

export default async function PrintKwitansiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const kwtId = Number(id);
  if (isNaN(kwtId)) notFound();

  const [kwt, perusahaan] = await Promise.all([
    db.kwitansi.findUnique({
      where: { id: kwtId },
      include: {
        pelanggan: true,
      },
    }),
    db.perusahaan.findFirst(),
  ]);

  if (!kwt) notFound();

  return (
    <div
      style={{
        background: '#fff',
        color: '#111827',
        fontFamily: "'Segoe UI', Roboto, sans-serif",
        padding: '2.5rem',
        maxWidth: '850px',
        margin: '0 auto',
        minHeight: '100vh',
      }}
    >
      <div className="no-print" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
        <PrintButton />
      </div>

      {/* Kwitansi Box Border */}
      <div
        style={{
          border: '3px double #1e293b',
          borderRadius: '8px',
          padding: '2rem',
          background: '#fff',
          position: 'relative',
        }}
      >
        {/* Header Kop Surat */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderBottom: '2px solid #0f172a',
            paddingBottom: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              {perusahaan?.namaPerusahaan || 'PT Tengon Corp INDONESIA'}
            </h1>
            <div style={{ fontSize: '0.8rem', color: '#475569', maxWidth: '380px', marginTop: '0.2rem' }}>
              {perusahaan?.alamat}
              {perusahaan?.kota && `, ${perusahaan.kota}`}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#475569' }}>
              {perusahaan?.noTelp && `Telp: ${perusahaan.noTelp}`}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <h2
              style={{
                fontSize: '1.75rem',
                fontWeight: 900,
                color: '#1e293b',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              KWITANSI
            </h2>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>
              No: {kwt.noKwitansi}
            </div>
          </div>
        </div>

        {/* Content Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontSize: '0.9rem', marginBottom: '2rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 600, color: '#475569' }}>Telah Terima Dari</span>
            <span style={{ fontWeight: 800, fontSize: '1.05rem', borderBottom: '1px dotted #94a3b8', paddingBottom: '2px' }}>
              : {kwt.pelanggan.nama}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 600, color: '#475569' }}>Uang Sejumlah</span>
            <div
              style={{
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                padding: '0.5rem 0.75rem',
                borderRadius: '4px',
                fontStyle: 'italic',
                fontWeight: 700,
                color: '#0f172a',
              }}
            >
              # {kwt.terbilang} #
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 600, color: '#475569' }}>Untuk Pembayaran</span>
            <span style={{ borderBottom: '1px dotted #94a3b8', paddingBottom: '2px', lineHeight: 1.6 }}>
              : {kwt.untukPembayaran}
            </span>
          </div>
        </div>

        {/* Footer Nominal & Signature */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '2rem' }}>
          {/* Nominal Box */}
          <div>
            <div
              style={{
                background: '#e0e7ff',
                border: '2px solid #3b82f6',
                borderRadius: '6px',
                padding: '0.6rem 1.25rem',
                display: 'inline-block',
              }}
            >
              <div style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 700 }}>JUMLAH :</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, fontFamily: 'monospace', color: '#1e3a8a' }}>
                {formatRupiah(Number(kwt.nilai))}
              </div>
            </div>
          </div>

          {/* Signature */}
          <div style={{ textAlign: 'center', minWidth: '220px' }}>
            <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '4.5rem' }}>
              {perusahaan?.kota || 'Jakarta'}, {formatDate(kwt.tglKwitansi)}
            </div>
            <div
              style={{
                borderTop: '1px solid #1e293b',
                paddingTop: '0.25rem',
                fontSize: '0.85rem',
                fontWeight: 700,
              }}
            >
              ( {kwt.createdBy || 'Kasir / Penerima'} )
            </div>
          </div>
        </div>

        {/* Notes Footnote */}
        {kwt.footer && (
          <div
            style={{
              marginTop: '2rem',
              borderTop: '1px solid #e2e8f0',
              paddingTop: '0.75rem',
              fontSize: '0.75rem',
              color: '#64748b',
              fontStyle: 'italic',
            }}
          >
            * {kwt.footer}
          </div>
        )}
      </div>
    </div>
  );
}
