import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileCheck2 } from 'lucide-react';

export default async function FakturMasukanPage() {
  const list = await db.fakturMasukan.findMany({
    orderBy: { tglFaktur: 'desc' },
    include: { supplier: true },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faktur Pajak Masukan</h1>
          <p className="page-desc">Daftar Faktur Pajak Masukan dari supplier untuk pengkreditan PPN</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. Seri Faktur Pajak</th>
              <th>Tanggal</th>
              <th>Masa Pajak</th>
              <th>Supplier / PKP Penjual</th>
              <th>NPWP</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'center' }}>Kredit</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileCheck2 size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Faktur Pajak Masukan.</div>
                </td>
              </tr>
            ) : (
              list.map((f) => (
                <tr key={f.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{f.noFaktur}</td>
                  <td>{formatDate(f.tglFaktur)}</td>
                  <td>{String(f.masaPajak).padStart(2, '0')} / {f.tahunPajak}</td>
                  <td>{f.nama}</td>
                  <td style={{ fontFamily: 'monospace' }}>{f.npwp}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(f.dpp))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{formatRupiah(Number(f.ppn))}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${f.isDikreditkan ? 'badge-success' : 'badge-neutral'}`}>
                      {f.isDikreditkan ? 'Dikreditkan' : 'Tidak'}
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

