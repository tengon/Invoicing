import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah, formatNumber } from '@/lib/format';
import { Package, Plus, Search } from 'lucide-react';

export default async function BarangPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const items = await db.item.findMany({
    where: q
      ? {
          OR: [
            { kode: { contains: q, mode: 'insensitive' } },
            { nama: { contains: q, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { kode: 'asc' },
    include: {
      stok: true,
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Barang & Jasa</h1>
          <p className="page-desc">
            Katalog barang dagang, harga jual bertingkat, dan status pelacakan stok inventori
          </p>
        </div>
        <Link href="/master/barang/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Tambah Barang</span>
        </Link>
      </div>

      {/* Filter / Search */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari berdasarkan Kode atau Nama Barang..."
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

      {/* Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Barang / Jasa</th>
              <th>Satuan</th>
              <th>Tipe</th>
              <th style={{ textAlign: 'right' }}>Harga Jual</th>
              <th style={{ textAlign: 'right' }}>Stok Fisik</th>
              <th style={{ textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Package size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data barang yang ditemukan.</div>
                </td>
              </tr>
            ) : (
              items.map((it) => {
                const totalQty = it.stok.reduce((acc, s) => acc + Number(s.qty), 0);
                return (
                  <tr key={it.kode}>
                    <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                      <Link href={`/master/barang/${it.kode}`} style={{ color: 'var(--accent-primary)' }}>
                        {it.kode}
                      </Link>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{it.nama}</div>
                      {it.keterangan && (
                        <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                          {it.keterangan}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-info">{it.satuan}</span>
                    </td>
                    <td>
                      {it.isJasa ? (
                        <span className="badge badge-warning">Jasa</span>
                      ) : (
                        <span className="badge badge-success">Inventory</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                      {formatRupiah(Number(it.hargaJual1))}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                      {it.isInventory ? formatNumber(totalQty, 2) : '-'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <Link href={`/master/barang/${it.kode}`} className="btn btn-secondary btn-sm">
                        Edit
                      </Link>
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
