import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatDate, formatNumber } from '@/lib/format';
import { PrintButton } from '../../invoice/[id]/PrintButton';

export default async function PrintSuratJalanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sjId = Number(id);
  if (isNaN(sjId)) notFound();

  const [sj, perusahaan] = await Promise.all([
    db.suratJalan.findUnique({
      where: { id: sjId },
      include: {
        pelanggan: true,
        gudang: true,
        details: {
          include: { item: true },
          orderBy: { noUrut: 'asc' },
        },
      },
    }),
    db.perusahaan.findFirst(),
  ]);

  if (!sj) notFound();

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

      {/* Header Kop Surat */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          borderBottom: '2px solid #1e293b',
          paddingBottom: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
            {perusahaan?.namaPerusahaan || 'PT Tengon Corp INDONESIA'}
          </h1>
          <div style={{ fontSize: '0.825rem', color: '#475569', maxWidth: '380px', marginTop: '0.25rem' }}>
            {perusahaan?.alamat}
            {perusahaan?.kota && `, ${perusahaan.kota}`}
          </div>
          <div style={{ fontSize: '0.825rem', color: '#475569' }}>
            {perusahaan?.noTelp && `Telp: ${perusahaan.noTelp}`} {perusahaan?.email && `• ${perusahaan.email}`}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <h2
            style={{
              fontSize: '1.5rem',
              fontWeight: 900,
              color: '#1e293b',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            SURAT JALAN
          </h2>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>
            {sj.noSj}
          </div>
          <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '0.25rem' }}>
            Tanggal: {formatDate(sj.tglSj)}
          </div>
        </div>
      </div>

      {/* Info Pelanggan & Pengiriman */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1.5rem',
          marginBottom: '1.5rem',
          fontSize: '0.85rem',
        }}
      >
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.85rem' }}>
          <div style={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', fontSize: '0.75rem', marginBottom: '0.4rem' }}>
            KEPADA YTH:
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sj.pelanggan.nama}</div>
          <div style={{ color: '#475569', marginTop: '0.2rem' }}>{sj.pelanggan.alamat || '-'}</div>
          {sj.pelanggan.noTelp && <div style={{ color: '#64748b' }}>Telp: {sj.pelanggan.noTelp}</div>}
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.85rem' }}>
          <div style={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', fontSize: '0.75rem', marginBottom: '0.4rem' }}>
            KETERANGAN PENGIRIMAN:
          </div>
          <div><span style={{ color: '#64748b' }}>Alamat Kirim: </span>{sj.alamatKirim || sj.pelanggan.alamat || '-'}</div>
          <div><span style={{ color: '#64748b' }}>No. Kendaraan: </span><strong>{sj.noKendaraan || '-'}</strong></div>
          <div><span style={{ color: '#64748b' }}>Gudang Asal: </span>{sj.gudang.nama}</div>
          <div><span style={{ color: '#64748b' }}>No. PO Pelanggan: </span>{sj.noPoPelanggan || '-'}</div>
        </div>
      </div>

      {/* Tabel Items */}
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '0.85rem',
          marginBottom: '2rem',
        }}
      >
        <thead>
          <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
            <th style={{ padding: '0.6rem', textAlign: 'center', width: '40px' }}>No</th>
            <th style={{ padding: '0.6rem', textAlign: 'left', width: '130px' }}>Kode Barang</th>
            <th style={{ padding: '0.6rem', textAlign: 'left' }}>Nama Barang & Spesifikasi</th>
            <th style={{ padding: '0.6rem', textAlign: 'right', width: '100px' }}>Kuantum</th>
            <th style={{ padding: '0.6rem', textAlign: 'center', width: '80px' }}>Satuan</th>
          </tr>
        </thead>
        <tbody>
          {sj.details.map((d, idx) => (
            <tr key={d.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: '0.6rem', textAlign: 'center' }}>{idx + 1}</td>
              <td style={{ padding: '0.6rem', fontFamily: 'monospace', fontWeight: 600 }}>{d.kodeItem}</td>
              <td style={{ padding: '0.6rem' }}>
                <div style={{ fontWeight: 600 }}>{d.item.nama}</div>
                {d.keterangan && d.keterangan !== d.item.nama && (
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{d.keterangan}</div>
                )}
              </td>
              <td style={{ padding: '0.6rem', textAlign: 'right', fontWeight: 700, fontSize: '0.95rem' }}>
                {formatNumber(Number(d.qty), 0)}
              </td>
              <td style={{ padding: '0.6rem', textAlign: 'center' }}>{d.satuan || d.item.satuan}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {sj.keterangan && (
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.75rem', marginBottom: '2.5rem', fontSize: '0.825rem', color: '#475569' }}>
          <strong>Catatan: </strong>{sj.keterangan}
        </div>
      )}

      {/* Tanda Tangan 4 Kolom Standard Logistik Tengon Corp */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', textAlign: 'center', marginTop: '2.5rem' }}>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Tanda Terima (Customer):</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '85%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            ( Tanda Tangan & Cap )
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Pengemudi / Ekspedisi:</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '85%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            ( .............................. )
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Bagian Gudang:</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '85%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            ( .............................. )
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Hormat Kami (Admin):</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '85%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            {sj.createdBy || 'Bagian Pengiriman'}
          </div>
        </div>
      </div>
    </div>
  );
}
