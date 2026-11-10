import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { ShoppingCart, Plus, Search, CheckCircle2, Clock } from 'lucide-react';

export default async function SalesOrderListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;

  const whereClause: Prisma.SalesOrderWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noSo: { contains: q, mode: 'insensitive' } },
      { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
      { noPoPelanggan: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (status === 'open') {
    whereClause.isClosed = false;
  } else if (status === 'closed') {
    whereClause.isClosed = true;
  }

  const salesOrders = await db.salesOrder.findMany({
    where: whereClause,
    orderBy: { tglSo: 'desc' },
    include: {
      pelanggan: true,
      suratJalan: { select: { id: true, noSj: true } },
      invoices: { select: { id: true, noInvoice: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sales Order (Pesanan Penjualan)</h1>
          <p className="page-desc">
            Manajemen pesanan penjualan pelanggan, monitoring pemenuhan barang, dan penerbitan Surat Jalan
          </p>
        </div>
        <Link href="/penjualan/sales-order/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Sales Order Baru</span>
        </Link>
      </div>

      {/* Filter / Search Bar */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. SO, Nama Pelanggan, atau No. PO..."
              className="form-input"
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
          </div>

          <select name="status" defaultValue={status || ''} className="form-select" style={{ width: '160px' }}>
            <option value="">Semua Status</option>
            <option value="open">Open (Berjalan)</option>
            <option value="closed">Closed (Selesai)</option>
          </select>

          <button type="submit" className="btn btn-secondary">
            Filter
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. Sales Order</th>
              <th>Tanggal</th>
              <th>Pelanggan</th>
              <th>No. PO Pelanggan</th>
              <th>Tgl Kirim</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'right' }}>Total Order</th>
              <th style={{ textAlign: 'center' }}>Dokumen Terkait</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {salesOrders.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <ShoppingCart size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data Sales Order. Klik tombol &ldquo;Buat Sales Order Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              salesOrders.map((so) => (
                <tr key={so.id}>
                  <td>
                    <Link
                      href={`/penjualan/sales-order/${so.id}`}
                      style={{ fontWeight: 600, color: 'var(--accent-primary)' }}
                    >
                      {so.noSo}
                    </Link>
                  </td>
                  <td>{formatDate(so.tglSo)}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{so.pelanggan.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{so.pelanggan.kode}</div>
                  </td>
                  <td>{so.noPoPelanggan || '-'}</td>
                  <td>{formatDate(so.tglKirim)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(so.dpp))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(so.ppn))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                    {formatRupiah(Number(so.total))}
                  </td>
                  <td style={{ textAlign: 'center', fontSize: '0.75rem' }}>
                    {so.suratJalan.length > 0 && (
                      <span className="badge badge-info" style={{ marginRight: '4px' }}>
                        {so.suratJalan.length} SJ
                      </span>
                    )}
                    {so.invoices.length > 0 && (
                      <span className="badge badge-success">
                        {so.invoices.length} Inv
                      </span>
                    )}
                    {so.suratJalan.length === 0 && so.invoices.length === 0 && (
                      <span style={{ color: 'var(--text-muted)' }}>-</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {so.isClosed ? (
                      <span className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={12} /> Closed
                      </span>
                    ) : (
                      <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> Open
                      </span>
                    )}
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
