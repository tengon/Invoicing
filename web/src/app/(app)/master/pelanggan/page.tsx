import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah } from '@/lib/format';
import { Users, Plus, Search, MapPin, Phone } from 'lucide-react';

export default async function PelangganPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const customers = await db.pelanggan.findMany({
    where: q
      ? {
          OR: [
            { kode: { contains: q, mode: 'insensitive' } },
            { nama: { contains: q, mode: 'insensitive' } },
            { npwp: { contains: q, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { kode: 'asc' },
    include: { top: true },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Pelanggan</h1>
          <p className="page-desc">
            Kelola data pembeli, identitas Wajib Pajak (NPWP/NITKU), dan batas kredit piutang
          </p>
        </div>
        <Link href="/master/pelanggan/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Tambah Pelanggan</span>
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
              placeholder="Cari berdasarkan Kode, Nama Pelanggan, atau NPWP..."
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
              <th>Nama Pelanggan</th>
              <th>NPWP / NITKU</th>
              <th>Kontak</th>
              <th>Term of Payment</th>
              <th style={{ textAlign: 'right' }}>Batas Piutang</th>
              <th style={{ textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Users size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data pelanggan yang ditemukan.</div>
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.kode}>
                  <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                    <Link href={`/master/pelanggan/${c.kode}`} style={{ color: 'var(--accent-primary)' }}>
                      {c.kode}
                    </Link>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{c.nama}</div>
                    {c.alamat && (
                      <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <MapPin size={12} />
                        <span>{c.alamat}</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.815rem' }}>
                      {c.npwp || '-'}
                    </div>
                    {c.nitku && (
                      <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                        NITKU: {c.nitku}
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.815rem' }}>{c.contactPerson || '-'}</div>
                    {c.noTelp && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <Phone size={11} />
                        <span>{c.noTelp}</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-info">
                      {c.top?.nama || 'COD (Tunai)'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {Number(c.maxPiutang) > 0 ? formatRupiah(Number(c.maxPiutang)) : '-'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <Link href={`/master/pelanggan/${c.kode}`} className="btn btn-secondary btn-sm">
                      Edit
                    </Link>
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
