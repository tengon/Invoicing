import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Hash } from 'lucide-react';

export default async function MasterNsfpPage() {
  const list = await db.nomorSeriFp.findMany({ orderBy: { tahun: 'desc' } });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nomor Seri Faktur Pajak (NSFP)</h1>
          <p className="page-desc">Jatah rentang Nomor Seri Faktur Pajak dari DJP untuk penerbitan Faktur Pajak Keluaran</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tahun Pajak</th>
              <th>No. Surat Pemberian NSFP</th>
              <th>Tgl Surat</th>
              <th>Nomor Awal</th>
              <th>Nomor Akhir</th>
              <th>Nomor Terakhir Terpakai</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Hash size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data rentang Nomor Seri Faktur Pajak.</div>
                </td>
              </tr>
            ) : (
              list.map((n) => (
                <tr key={n.id}>
                  <td style={{ fontWeight: 600 }}>{n.tahun}</td>
                  <td>{n.noSurat || '-'}</td>
                  <td>{formatDate(n.tglSurat)}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{String(n.noAwal)}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{String(n.noAkhir)}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--accent-primary)' }}>
                    {n.noTerakhir ? String(n.noTerakhir) : 'Belum digunakan'}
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

