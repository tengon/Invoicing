import { db } from '@/lib/db';
import { formatRupiah } from '@/lib/format';
import { Calculator } from 'lucide-react';

export default async function Spt1111Page() {
  const list = await db.spt1111.findMany({
    orderBy: [{ tahun: 'desc' }, { masa: 'desc' }],
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">SPT Masa PPN 1111</h1>
          <p className="page-desc">Rekapitulasi Pajak Keluaran, Pajak Masukan, dan perhitungan Kurang/Lebih Bayar PPN</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Masa / Tahun Pajak</th>
              <th>Pembetulan</th>
              <th style={{ textAlign: 'right' }}>PPN Keluaran</th>
              <th style={{ textAlign: 'right' }}>PPN Masukan</th>
              <th style={{ textAlign: 'right' }}>Kurang / (Lebih) Bayar</th>
              <th>NTPN</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Calculator size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada arsip SPT Masa PPN 1111.</div>
                </td>
              </tr>
            ) : (
              list.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{String(s.masa).padStart(2, '0')} / {s.tahun}</td>
                  <td>Pembetulan ke-{s.pembetulanKe}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(s.ppnKeluaran))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(s.ppnMasukan))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{formatRupiah(Number(s.kurangLebihBayar))}</td>
                  <td>{s.ntpn || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`badge ${s.isFinal ? 'badge-success' : 'badge-warning'}`}>
                      {s.isFinal ? 'Final' : 'Draft'}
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

