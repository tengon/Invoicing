import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Shield } from 'lucide-react';

export default async function SistemUserPage() {
  const list = await db.user.findMany({ orderBy: { id: 'asc' } });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pengaturan User & Hak Akses</h1>
          <p className="page-desc">Manajemen pengguna aplikasi dan otoritas akses modul</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Nama Lengkap</th>
              <th>Peran / Level</th>
              <th>Login Terakhir</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Shield size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data user.</div>
                </td>
              </tr>
            ) : (
              list.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}>{u.username}</td>
                  <td style={{ fontWeight: 600 }}>{u.nama}</td>
                  <td>
                    <span className={`badge ${u.isAdmin ? 'badge-info' : 'badge-neutral'}`}>
                      {u.isAdmin ? 'Administrator' : 'Operator'}
                    </span>
                  </td>
                  <td>{formatDate(u.lastLogin)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${u.aktif ? 'badge-success' : 'badge-danger'}`}>
                      {u.aktif ? 'Aktif' : 'Non-Aktif'}
                    </span>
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

