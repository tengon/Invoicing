import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { Truck, Plus, Search } from 'lucide-react';

export default async function BtbListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const whereClause: Prisma.BtbWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noBtb: { contains: q, mode: 'insensitive' } },
      { supplier: { nama: { contains: q, mode: 'insensitive' } } },
      { noSjSupplier: { contains: q, mode: 'insensitive' } },
    ];
  }

  const list = await db.btb.findMany({
    where: whereClause,
    orderBy: { tglBtb: 'desc' },
    include: {
      supplier: true,
      gudang: true,
      po: { select: { id: true, noPo: true } },
      details: { select: { id: true, qty: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bukti Terima Barang (BTB)</h1>
          <p className="page-desc">
            Pencatatan penerimaan barang dari supplier ke gudang dan penambahan stok otomatis
          </p>
        </div>
        <Link href="/pembelian/btb/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat BTB Baru</span>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. BTB, Nama Supplier, atau No. SJ Supplier..."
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
          <button type="submit" className="btn btn-secondary">
            Cari
          </button>
        </form>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. BTB</th>
              <th>Tanggal</th>
              <th>Supplier</th>
              <th>Gudang</th>
              <th>No. PO</th>
              <th>No. SJ Supplier</th>
              <th style={{ textAlign: 'center' }}>Total Qty</th>
              <th style={{ textAlign: 'right' }}>Nilai Barang (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Truck size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Bukti Terima Barang. Klik tombol &ldquo;Buat BTB Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              list.map((b) => {
                const totalQty = b.details.reduce((s, d) => s + Number(d.qty), 0);
                return (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>{b.noBtb}</td>
                    <td>{formatDate(b.tglBtb)}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{b.supplier.nama}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.supplier.kode}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{b.gudang.nama}</span>
                    </td>
                    <td>{b.po?.noPo || '-'}</td>
                    <td>{b.noSjSupplier || '-'}</td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{totalQty}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                      {formatRupiah(Number(b.nilai))}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

