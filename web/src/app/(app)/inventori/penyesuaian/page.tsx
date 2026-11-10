import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Package } from 'lucide-react';

export default async function PenyesuaianStokPage() {
  const list = await db.dokumenStok.findMany({
    where: { jenis: 'penyesuaian' },
    orderBy: { tgl: 'desc' },
    include: { gudang: true, details: { include: { item: true } } },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Penyesuaian Stok (Stock Adjustment)</h1>
          <p className="page-desc">Daftar dokumen koreksi dan penyesuaian fisik stok barang di gudang</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. Bukti</th>
              <th>Tanggal</th>
              <th>Gudang</th>
              <th>Keterangan</th>
              <th style={{ textAlign: 'center' }}>Jumlah Baris Item</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Package size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada dokumen Penyesuaian Stok.</div>
                </td>
              </tr>
            ) : (
              list.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{d.noBukti}</td>
                  <td>{formatDate(d.tgl)}</td>
                  <td><span className="badge badge-neutral">{d.gudang.nama}</span></td>
                  <td>{d.keterangan || '-'}</td>
                  <td style={{ textAlign: 'center' }}>{d.details.length}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge badge-success">{d.status.toUpperCase()}</span>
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

