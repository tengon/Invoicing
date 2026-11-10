import { db } from '@/lib/db';
import { Briefcase, Search } from 'lucide-react';

export default async function MasterSupplierPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const list = await db.supplier.findMany({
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
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Data Master Supplier</h1>
          <p className="page-desc">Daftar rekanan pemasok barang/jasa beserta identitas perpajakan (NPWP/PKP)</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari Kode, Nama Supplier, atau NPWP..."
              className="form-input"
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          </div>
          <button type="submit" className="btn btn-secondary">Cari</button>
        </form>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Supplier</th>
              <th>Alamat</th>
              <th>Telepon / Kontak</th>
              <th>NPWP</th>
              <th>TOP</th>
              <th style={{ textAlign: 'center' }}>Status PKP</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Briefcase size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Supplier.</div>
                </td>
              </tr>
            ) : (
              list.map((s) => (
                <tr key={s.kode}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--accent-primary)' }}>{s.kode}</td>
                  <td style={{ fontWeight: 600 }}>{s.nama}</td>
                  <td>{s.alamat || '-'}</td>
                  <td>{s.noTelp || s.contactPerson || '-'}</td>
                  <td style={{ fontFamily: 'monospace' }}>{s.npwp || '-'}</td>
                  <td>{s.kodeTop || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${s.isPkp ? 'badge-success' : 'badge-neutral'}`}>{s.isPkp ? 'PKP' : 'Non-PKP'}</span>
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

