import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { ShoppingCart, Plus, Search, CheckCircle2, Clock } from 'lucide-react';

export default async function PurchaseOrderListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;

  const whereClause: Prisma.PurchaseOrderWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noPo: { contains: q, mode: 'insensitive' } },
      { supplier: { nama: { contains: q, mode: 'insensitive' } } },
      { noPenawaran: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (status === 'open') whereClause.isClosed = false;
  else if (status === 'closed') whereClause.isClosed = true;

  const list = await db.purchaseOrder.findMany({
    where: whereClause,
    orderBy: { tglPo: 'desc' },
    include: {
      supplier: true,
      btb: { select: { id: true, noBtb: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Purchase Order (Pesanan Pembelian)</h1>
          <p className="page-desc">
            Penerbitan pesanan pembelian ke supplier dan monitoring penerimaan barang (BTB)
          </p>
        </div>
        <Link href="/pembelian/po/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Purchase Order Baru</span>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. PO, Nama Supplier, atau No. Penawaran..."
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

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. PO</th>
              <th>Tanggal</th>
              <th>Supplier</th>
              <th>No. Penawaran</th>
              <th>Tgl Kirim</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'right' }}>Total PO</th>
              <th style={{ textAlign: 'center' }}>BTB</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <ShoppingCart size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Purchase Order. Klik tombol &ldquo;Buat Purchase Order Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              list.map((po) => (
                <tr key={po.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>{po.noPo}</td>
                  <td>{formatDate(po.tglPo)}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{po.supplier.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{po.supplier.kode}</div>
                  </td>
                  <td>{po.noPenawaran || '-'}</td>
                  <td>{formatDate(po.tglKirim)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(po.dpp))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(po.ppn))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                    {formatRupiah(Number(po.total))}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {po.btb.length > 0 ? (
                      <span className="badge badge-info">{po.btb.length} BTB</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>-</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {po.isClosed ? (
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

