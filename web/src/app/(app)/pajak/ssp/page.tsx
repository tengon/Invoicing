import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileText } from 'lucide-react';

export default async function SspPage() {
  const list = await db.ssp.findMany({
    orderBy: [{ tahun: 'desc' }, { masa: 'desc' }],
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Surat Setoran Pajak (SSP / e-Billing)</h1>
          <p className="page-desc">Daftar pembayaran pajak (MAP / Kode Jenis Setoran) dan pencatatan NTPN</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Masa / Tahun</th>
              <th>KAP - KJS</th>
              <th>Kode Billing</th>
              <th>Tgl Setor</th>
              <th>NTPN</th>
              <th>Uraian</th>
              <th style={{ textAlign: 'right' }}>Jumlah Setor (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileText size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Surat Setoran Pajak (SSP).</div>
                </td>
              </tr>
            ) : (
              list.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>{String(s.masa).padStart(2, '0')} / {s.tahun}</td>
                  <td style={{ fontFamily: 'monospace' }}>{s.kodeJenisPajak} - {s.kodeSetoran}</td>
                  <td style={{ fontFamily: 'monospace' }}>{s.kodeBilling || '-'}</td>
                  <td>{formatDate(s.tglSetor)}</td>
                  <td style={{ fontFamily: 'monospace' }}>{s.ntpn || '-'}</td>
                  <td>{s.uraian || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{formatRupiah(Number(s.jumlah))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

