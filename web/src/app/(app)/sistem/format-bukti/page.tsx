import { db } from '@/lib/db';
import { Hash } from 'lucide-react';

export default async function FormatNoBuktiPage() {
  const list = await db.formatNoBukti.findMany({ orderBy: { jenisDok: 'asc' } });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Format Nomor Bukti Dokumen</h1>
          <p className="page-desc">Pengaturan pola penomoran otomatis untuk Sales Order, Surat Jalan, Invoice, Kwitansi, dan Pembayaran</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode Dokumen</th>
              <th>Nama Dokumen</th>
              <th>Pola Penomoran</th>
              <th>Periode Reset Counter</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Hash size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada pengaturan format nomor bukti.</div>
                </td>
              </tr>
            ) : (
              list.map((f) => (
                <tr key={f.jenisDok}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}>{f.jenisDok}</td>
                  <td style={{ fontWeight: 500 }}>{f.nama}</td>
                  <td style={{ fontFamily: 'monospace' }}>{f.pola}</td>
                  <td><span className="badge badge-info">{f.reset.toUpperCase()}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

