import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate, formatNumber } from '@/lib/format';
import { terbilangRupiah } from '@/lib/terbilang';
import { PrintButton } from '../../invoice/[id]/PrintButton';

export default async function PrintSalesOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const soId = Number(id);
  if (isNaN(soId)) notFound();

  const [so, perusahaan] = await Promise.all([
    db.salesOrder.findUnique({
      where: { id: soId },
      include: {
        pelanggan: true,
        details: {
          include: { item: true },
          orderBy: { noUrut: 'asc' },
        },
      },
    }),
    db.perusahaan.findFirst(),
  ]);

  if (!so) notFound();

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
            SALES ORDER
          </h2>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>
            {so.noSo}
          </div>
          <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '0.25rem' }}>
            Tanggal: {formatDate(so.tglSo)}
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
            PEMESAN (CUSTOMER):
          </div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{so.pelanggan.nama}</div>
          <div style={{ color: '#475569', marginTop: '0.2rem' }}>{so.pelanggan.alamat || '-'}</div>
          {so.pelanggan.noTelp && <div style={{ color: '#64748b' }}>Telp: {so.pelanggan.noTelp}</div>}
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.85rem' }}>
          <div style={{ fontWeight: 700, color: '#475569', textTransform: 'uppercase', fontSize: '0.75rem', marginBottom: '0.4rem' }}>
            ALAMAT PENGIRIMAN & PO:
          </div>
          <div><span style={{ color: '#64748b' }}>Kirim Ke: </span>{so.alamatKirim || so.pelanggan.alamat || '-'}</div>
          <div><span style={{ color: '#64748b' }}>No. PO Pelanggan: </span><strong>{so.noPoPelanggan || '-'}</strong></div>
          <div><span style={{ color: '#64748b' }}>Target Kirim: </span>{formatDate(so.tglKirim)}</div>
          <div><span style={{ color: '#64748b' }}>Term of Payment: </span>{so.kodeTop || 'Cash / Default'}</div>
        </div>
      </div>

      {/* Tabel Items */}
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '0.85rem',
          marginBottom: '1.5rem',
        }}
      >
        <thead>
          <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
            <th style={{ padding: '0.6rem', textAlign: 'center', width: '35px' }}>No</th>
            <th style={{ padding: '0.6rem', textAlign: 'left' }}>Kode & Nama Barang</th>
            <th style={{ padding: '0.6rem', textAlign: 'right', width: '70px' }}>Qty</th>
            <th style={{ padding: '0.6rem', textAlign: 'center', width: '60px' }}>Satuan</th>
            <th style={{ padding: '0.6rem', textAlign: 'right', width: '110px' }}>Harga</th>
            <th style={{ padding: '0.6rem', textAlign: 'right', width: '70px' }}>Diskon</th>
            <th style={{ padding: '0.6rem', textAlign: 'right', width: '120px' }}>Jumlah</th>
          </tr>
        </thead>
        <tbody>
          {so.details.map((d, idx) => (
            <tr key={d.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: '0.55rem', textAlign: 'center' }}>{idx + 1}</td>
              <td style={{ padding: '0.55rem' }}>
                <div style={{ fontWeight: 600 }}>{d.item.nama}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  {d.kodeItem} {d.keterangan && d.keterangan !== d.item.nama ? `• ${d.keterangan}` : ''}
                </div>
              </td>
              <td style={{ padding: '0.55rem', textAlign: 'right', fontWeight: 600 }}>{formatNumber(Number(d.qty), 0)}</td>
              <td style={{ padding: '0.55rem', textAlign: 'center' }}>{d.satuan || d.item.satuan}</td>
              <td style={{ padding: '0.55rem', textAlign: 'right', fontFamily: 'monospace' }}>
                {formatRupiah(Number(d.hargaSatuan))}
              </td>
              <td style={{ padding: '0.55rem', textAlign: 'right', fontFamily: 'monospace' }}>
                {Number(d.diskon) > 0 ? formatRupiah(Number(d.diskon)) : '-'}
              </td>
              <td style={{ padding: '0.55rem', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                {formatRupiah(Number(d.jumlah))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Terbilang & Totals */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.85rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            TERBILANG:
          </div>
          <div style={{ fontStyle: 'italic', fontWeight: 600, fontSize: '0.9rem', color: '#1e293b', marginTop: '0.25rem' }}>
            # {terbilangRupiah(Number(so.total))} #
          </div>
          {so.keterangan && (
            <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: '#475569' }}>
              <strong>Keterangan: </strong>{so.keterangan}
            </div>
          )}
        </div>

        <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Subtotal:</span>
            <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.subtotal))}</span>
          </div>
          {Number(so.diskon) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}>
              <span>Diskon:</span>
              <span style={{ fontFamily: 'monospace' }}>- {formatRupiah(Number(so.diskon))}</span>
            </div>
          )}
          {Number(so.uangMuka) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb' }}>
              <span>Uang Muka (DP):</span>
              <span style={{ fontFamily: 'monospace' }}>- {formatRupiah(Number(so.uangMuka))}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>DPP:</span>
            <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.dpp))}</span>
          </div>
          {so.isPpn && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>PPN ({Number(so.tarifPpn)}%):</span>
              <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.ppn))}</span>
            </div>
          )}
          {Number(so.ongkosKirim) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Ongkos Kirim:</span>
              <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.ongkosKirim))}</span>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 800,
              fontSize: '1.05rem',
              borderTop: '2px solid #0f172a',
              paddingTop: '0.4rem',
              marginTop: '0.2rem',
            }}
          >
            <span>TOTAL:</span>
            <span style={{ color: '#2563eb', fontFamily: 'monospace' }}>{formatRupiah(Number(so.total))}</span>
          </div>
        </div>
      </div>

      {/* Tanda Tangan Standard Tengon Corp */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', textAlign: 'center', marginTop: '2rem' }}>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Diterima Oleh (Customer):</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '80%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            ( Tanda Tangan & Cap )
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Disiapkan Oleh:</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '80%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            {so.createdBy || 'Bagian Penjualan'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '4rem' }}>Disetujui Oleh:</div>
          <div style={{ borderTop: '1px solid #94a3b8', width: '80%', margin: '0 auto', paddingTop: '0.25rem', fontSize: '0.8rem', fontWeight: 600 }}>
            ( Manajemen / Pimpinan )
          </div>
        </div>
      </div>
    </div>
  );
}
