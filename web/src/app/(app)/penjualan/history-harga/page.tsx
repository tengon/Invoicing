import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate, formatNumber } from '@/lib/format';
import { History, Search, ArrowLeft } from 'lucide-react';

export default async function HistoryHargaJualPage({
  searchParams,
}: {
  searchParams: Promise<{ barang?: string; pelanggan?: string }>;
}) {
  const { barang, pelanggan } = await searchParams;

  const [items, customers] = await Promise.all([
    db.item.findMany({
      where: { aktif: true },
      select: { kode: true, nama: true },
      orderBy: { kode: 'asc' },
    }),
    db.pelanggan.findMany({
      where: { aktif: true },
      select: { kode: true, nama: true },
      orderBy: { kode: 'asc' },
    }),
  ]);

  const whereClause: Prisma.InvoiceDetailWhereInput = {};
  if (barang) {
    whereClause.kodeItem = barang;
  }
  if (pelanggan) {
    whereClause.invoice = { kodePelanggan: pelanggan };
  }

  const history = await db.invoiceDetail.findMany({
    where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
    orderBy: { invoice: { tglInvoice: 'desc' } },
    take: 100,
    include: {
      item: true,
      invoice: {
        include: { pelanggan: true },
      },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/invoice" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Cek History Harga Jual</h1>
            <p className="page-desc">
              Pencarian riwayat histori harga jual per pelanggan dan per barang dari data invoice sebelumnya
            </p>
          </div>
        </div>
      </div>

      {/* Filter Card */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1.25rem' }}>
        <form method="GET" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label className="form-label">Filter Barang / Jasa</label>
            <select name="barang" defaultValue={barang || ''} className="form-select">
              <option value="">-- Semua Barang --</option>
              {items.map((it) => (
                <option key={it.kode} value={it.kode}>
                  {it.kode} - {it.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Filter Pelanggan</label>
            <select name="pelanggan" defaultValue={pelanggan || ''} className="form-select">
              <option value="">-- Semua Pelanggan --</option>
              {customers.map((c) => (
                <option key={c.kode} value={c.kode}>
                  {c.kode} - {c.nama}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <Search size={16} />
              <span>Cari History</span>
            </button>
            {(barang || pelanggan) && (
              <Link href="/penjualan/history-harga" className="btn btn-secondary">
                Reset
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Results Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>No. Invoice</th>
              <th>Nama Pelanggan</th>
              <th>Kode Barang</th>
              <th>Nama Barang / Deskripsi</th>
              <th style={{ textAlign: 'right' }}>Qty</th>
              <th>Satuan</th>
              <th style={{ textAlign: 'right' }}>Harga Satuan</th>
              <th style={{ textAlign: 'right' }}>Diskon %</th>
              <th style={{ textAlign: 'right' }}>Subtotal Net</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <History size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data riwayat harga yang cocok dengan kriteria pencarian.</div>
                </td>
              </tr>
            ) : (
              history.map((row) => (
                <tr key={row.id}>
                  <td>{formatDate(row.invoice.tglInvoice)}</td>
                  <td>
                    <Link
                      href={`/penjualan/invoice/${row.invoice.id}`}
                      style={{ fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'monospace' }}
                    >
                      {row.invoice.noInvoice}
                    </Link>
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{row.invoice.pelanggan.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{row.invoice.pelanggan.kode}</div>
                  </td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{row.kodeItem}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{row.item.nama}</div>
                    {row.keterangan && row.keterangan !== row.item.nama && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{row.keterangan}</div>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatNumber(Number(row.qty), 0)}</td>
                  <td>{row.satuan || row.item.satuan}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {formatRupiah(Number(row.hargaSatuan))}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    {Number(row.diskonPersen) > 0 ? `${Number(row.diskonPersen)}%` : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                    {formatRupiah(Number(row.jumlah))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
