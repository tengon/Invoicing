import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { ArrowLeftRight } from 'lucide-react';

export default async function TransferGudangPage() {
  const list = await db.dokumenStok.findMany({
    where: { jenis: 'transfer' },
    orderBy: { tgl: 'desc' },
    include: { gudang: true, gudangTujuan: true, details: true },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transfer Antar Gudang</h1>
          <p className="page-desc">Mutasi perpindahan barang dari gudang asal ke gudang tujuan</p>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. Bukti</th>
              <th>Tanggal</th>
              <th>Gudang Asal</th>
              <th>Gudang Tujuan</th>
              <th>Keterangan</th>
              <th style={{ textAlign: 'center' }}>Total Item</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <ArrowLeftRight size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada transaksi Transfer Antar Gudang.</div>
                </td>
              </tr>
            ) : (
              list.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{d.noBukti}</td>
                  <td>{formatDate(d.tgl)}</td>
                  <td><span className="badge badge-neutral">{d.gudang.nama}</span></td>
                  <td><span className="badge badge-info">{d.gudangTujuan?.nama || '-'}</span></td>
                  <td>{d.keterangan || '-'}</td>
                  <td style={{ textAlign: 'center' }}>{d.details.length}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

