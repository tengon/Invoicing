import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate, formatNumber } from '@/lib/format';
import { terbilangRupiah } from '@/lib/terbilang';
import { PrintButton } from './PrintButton';

export default async function PrintInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invoiceId = Number(id);
  if (isNaN(invoiceId)) notFound();

  const [invoice, perusahaan, pref] = await Promise.all([
    db.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        pelanggan: true,
        details: {
          include: { item: true },
          orderBy: { noUrut: 'asc' },
        },
      },
    }),
    db.perusahaan.findFirst(),
    db.preferensi.findFirst(),
  ]);

  if (!invoice) notFound();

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
          <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.2rem' }}>
            {perusahaan?.alamat} {perusahaan?.kota} {perusahaan?.kodePos}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#475569' }}>
            Telp: {perusahaan?.noTelp || '-'} • Email: {perusahaan?.email || '-'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
            NPWP: {perusahaan?.npwp || '-'}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              fontSize: '1.75rem',
              fontWeight: 900,
              letterSpacing: '0.05em',
              color: '#1e3a8a',
            }}
          >
            {invoice.isPpn ? pref?.judulInvoice || 'FAKTUR PENJUALAN' : pref?.judulInvoiceNonPpn || 'INVOICE'}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'monospace', marginTop: '0.25rem' }}>
            {invoice.noInvoice}
          </div>
        </div>
      </div>

      {/* Bill To & Invoice Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
        <div>
          <div style={{ fontWeight: 700, color: '#64748b', textTransform: 'uppercase', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
            Kepada Yth:
          </div>
          <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
            {invoice.pelanggan.nama}
          </div>
          <div style={{ color: '#475569', marginTop: '0.2rem' }}>
            {invoice.pelanggan.alamat || '-'}
          </div>
          <div style={{ marginTop: '0.4rem', color: '#334155' }}>
            <strong>NPWP:</strong> {invoice.pelanggan.npwp || '-'}
          </div>
        </div>

        <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
          <table style={{ width: '100%', fontSize: '0.825rem' }}>
            <tbody>
              <tr>
                <td style={{ color: '#64748b', padding: '2px 0' }}>Tanggal:</td>
                <td style={{ fontWeight: 600, textAlign: 'right' }}>{formatDate(invoice.tglInvoice)}</td>
              </tr>
              <tr>
                <td style={{ color: '#64748b', padding: '2px 0' }}>Jatuh Tempo:</td>
                <td style={{ fontWeight: 600, textAlign: 'right' }}>{formatDate(invoice.tglJatuhTempo)}</td>
              </tr>
              <tr>
                <td style={{ color: '#64748b', padding: '2px 0' }}>Syarat Bayar:</td>
                <td style={{ fontWeight: 600, textAlign: 'right' }}>{invoice.kodeTop || 'COD (Tunai)'}</td>
              </tr>
              {invoice.noPoPelanggan && (
                <tr>
                  <td style={{ color: '#64748b', padding: '2px 0' }}>No. PO Pembeli:</td>
                  <td style={{ fontWeight: 600, textAlign: 'right' }}>{invoice.noPoPelanggan}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table of Items */}
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: '0.85rem',
          marginBottom: '1.5rem',
        }}
      >
        <thead>
          <tr style={{ background: '#f1f5f9', borderTop: '1px solid #cbd5e1', borderBottom: '2px solid #94a3b8' }}>
            <th style={{ padding: '8px', textAlign: 'center', width: '30px' }}>No</th>
            <th style={{ padding: '8px', textAlign: 'left' }}>Nama Barang / Jasa</th>
            <th style={{ padding: '8px', textAlign: 'center', width: '60px' }}>Satuan</th>
            <th style={{ padding: '8px', textAlign: 'right', width: '60px' }}>Qty</th>
            <th style={{ padding: '8px', textAlign: 'right', width: '110px' }}>Harga</th>
            <th style={{ padding: '8px', textAlign: 'right', width: '80px' }}>Diskon</th>
            <th style={{ padding: '8px', textAlign: 'right', width: '120px' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {invoice.details.map((d, i) => (
            <tr key={d.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: '8px', textAlign: 'center' }}>{i + 1}</td>
              <td style={{ padding: '8px' }}>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>{d.keterangan || d.item.nama}</div>
              </td>
              <td style={{ padding: '8px', textAlign: 'center' }}>{d.satuan}</td>
              <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'monospace' }}>
                {formatNumber(Number(d.qty), 2)}
              </td>
              <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'monospace' }}>
                {formatRupiah(Number(d.hargaSatuan))}
              </td>
              <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'monospace' }}>
                {Number(d.diskon) > 0 ? formatRupiah(Number(d.diskon)) : '-'}
              </td>
              <td style={{ padding: '8px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                {formatRupiah(Number(d.jumlah))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Terbilang & Totals */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            Terbilang:
          </div>
          <div style={{ fontStyle: 'italic', fontWeight: 600, color: '#0f172a', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            # {terbilangRupiah(Number(invoice.total))} #
          </div>

          {invoice.catatan && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#f8fafc', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#475569' }}>
              <strong>Keterangan Pembayaran:</strong>
              <div>{invoice.catatan}</div>
            </div>
          )}
        </div>

        <div>
          <table style={{ width: '100%', fontSize: '0.85rem' }}>
            <tbody>
              <tr>
                <td style={{ color: '#475569', padding: '3px 0' }}>Subtotal:</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(invoice.subtotal))}</td>
              </tr>
              {Number(invoice.diskon) > 0 && (
                <tr>
                  <td style={{ color: '#475569', padding: '3px 0' }}>Diskon Faktur:</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#dc2626' }}>
                    -{formatRupiah(Number(invoice.diskon))}
                  </td>
                </tr>
              )}
              {Number(invoice.uangMuka) > 0 && (
                <tr>
                  <td style={{ color: '#475569', padding: '3px 0' }}>Uang Muka:</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>-{formatRupiah(Number(invoice.uangMuka))}</td>
                </tr>
              )}
              <tr>
                <td style={{ color: '#475569', padding: '3px 0' }}>Dasar Pengenaan Pajak:</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(invoice.dpp))}</td>
              </tr>
              {invoice.isPpn && (
                <tr>
                  <td style={{ color: '#475569', padding: '3px 0' }}>PPN ({Number(invoice.tarifPpn)}%):</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(invoice.ppn))}</td>
                </tr>
              )}
              {Number(invoice.ongkosKirim) > 0 && (
                <tr>
                  <td style={{ color: '#475569', padding: '3px 0' }}>Ongkos Kirim:</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(invoice.ongkosKirim))}</td>
                </tr>
              )}
              {Number(invoice.materai) > 0 && (
                <tr>
                  <td style={{ color: '#475569', padding: '3px 0' }}>Materai:</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(invoice.materai))}</td>
                </tr>
              )}
              <tr style={{ borderTop: '2px solid #0f172a' }}>
                <td style={{ fontWeight: 800, fontSize: '1rem', padding: '6px 0', color: '#0f172a' }}>TOTAL:</td>
                <td style={{ fontWeight: 800, fontSize: '1.15rem', textAlign: 'right', fontFamily: 'monospace', color: '#1e3a8a' }}>
                  {formatRupiah(Number(invoice.total))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Signature Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3rem', fontSize: '0.85rem' }}>
        <div style={{ textAlign: 'center', width: '200px' }}>
          <div>Penerima / Pembeli,</div>
          <div style={{ height: '70px' }} />
          <div style={{ borderTop: '1px solid #94a3b8', fontWeight: 600 }}>( ................................. )</div>
        </div>

        <div style={{ textAlign: 'center', width: '200px' }}>
          <div>Hormat Kami,</div>
          <div style={{ fontWeight: 600 }}>{perusahaan?.namaPerusahaan}</div>
          <div style={{ height: '50px' }} />
          <div style={{ borderTop: '1px solid #94a3b8', fontWeight: 600 }}>( Bagian Keuangan )</div>
        </div>
      </div>
    </div>
  );
}
