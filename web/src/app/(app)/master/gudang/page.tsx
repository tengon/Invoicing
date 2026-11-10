import { db } from '@/lib/db';
import { Building2 } from 'lucide-react';

export default async function MasterGudangPage() {
  const list = await db.gudang.findMany({ orderBy: { kode: 'asc' } });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Data Master Gudang</h1>
          <p className="page-desc">Daftar lokasi penyimpanan barang dan penanggung jawab gudang</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode Gudang</th>
              <th>Nama Gudang</th>
              <th>Lokasi / Alamat</th>
              <th>Penanggung Jawab (PIC)</th>
              <th style={{ textAlign: 'center' }}>Default</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Building2 size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Gudang.</div>
                </td>
              </tr>
            ) : (
              list.map((g) => (
                <tr key={g.kode}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--accent-primary)' }}>{g.kode}</td>
                  <td style={{ fontWeight: 600 }}>{g.nama}</td>
                  <td>{g.lokasi || '-'}</td>
                  <td>{g.pic || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    {g.isDefault ? <span className="badge badge-info">Utama</span> : '-'}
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

