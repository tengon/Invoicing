import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileSpreadsheet, Search, User } from 'lucide-react';

export default async function KartuPiutangPage({
  searchParams,
}: {
  searchParams: Promise<{ pelanggan?: string }>;
}) {
  const { pelanggan: selectedPelanggan } = await searchParams;

  const customers = await db.pelanggan.findMany({
    orderBy: { kode: 'asc' },
    select: { kode: true, nama: true },
  });

  const activeCustomerKode = selectedPelanggan || (customers.length > 0 ? customers[0].kode : '');

  const customer = activeCustomerKode
    ? await db.pelanggan.findUnique({ where: { kode: activeCustomerKode } })
    : null;

  const history = activeCustomerKode
    ? await db.historiPiutang.findMany({
        where: { kodePelanggan: activeCustomerKode },
        orderBy: { tgl: 'asc' },
      })
    : [];

  let runningSaldo = 0;
  const ledgerRows = history.map((h) => {
    runningSaldo += Number(h.debet) - Number(h.kredit);
    return {
      ...h,
      saldo: runningSaldo,
    };
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kartu Piutang Pelanggan</h1>
          <p className="page-desc">
            Buku besar mutasi debet (faktur penjualan) dan kredit (pembayaran/retur) per pelanggan
          </p>
        </div>
      </div>

      {/* Customer Selector */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
            <User size={18} style={{ color: 'var(--accent-primary)' }} />
            <select
              name="pelanggan"
              defaultValue={activeCustomerKode}
              className="form-select"
              style={{ maxWidth: '400px' }}
            >
              {customers.map((c) => (
                <option key={c.kode} value={c.kode}>
                  {c.kode} - {c.nama}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            <Search size={14} />
            <span>Tampilkan Kartu</span>
          </button>
        </form>
      </div>

      {customer && (
        <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{customer.nama}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Kode: {customer.kode} • NPWP: {customer.npwp || '-'}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Saldo Piutang Saat Ini</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
              {formatRupiah(runningSaldo)}
            </div>
          </div>
        </div>
      )}

      {/* Ledger Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>No. Bukti Transaksi</th>
              <th>Jenis Transaksi</th>
              <th>Keterangan</th>
              <th style={{ textAlign: 'right' }}>Debet (Tagihan)</th>
              <th style={{ textAlign: 'right' }}>Kredit (Bayar/Retur)</th>
              <th style={{ textAlign: 'right' }}>Saldo Akhir</th>
            </tr>
          </thead>
          <tbody>
            {ledgerRows.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileSpreadsheet size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada mutasi piutang untuk pelanggan ini.</div>
                </td>
              </tr>
            ) : (
              ledgerRows.map((r, i) => (
                <tr key={i}>
                  <td>{formatDate(r.tgl)}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{r.noBukti}</td>
                  <td>
                    <span className="badge badge-info">{r.jenis.toUpperCase()}</span>
                  </td>
                  <td>{r.keterangan || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {Number(r.debet) > 0 ? formatRupiah(Number(r.debet)) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
                    {Number(r.kredit) > 0 ? formatRupiah(Number(r.kredit)) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {formatRupiah(r.saldo)}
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
