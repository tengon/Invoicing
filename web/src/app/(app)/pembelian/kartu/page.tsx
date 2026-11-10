import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileSpreadsheet, Search, Briefcase } from 'lucide-react';

export default async function KartuHutangPage({
  searchParams,
}: {
  searchParams: Promise<{ supplier?: string }>;
}) {
  const { supplier: selectedSupplier } = await searchParams;

  const suppliers = await db.supplier.findMany({
    orderBy: { kode: 'asc' },
    select: { kode: true, nama: true },
  });

  const activeSupplierKode = selectedSupplier || (suppliers.length > 0 ? suppliers[0].kode : '');

  const supplier = activeSupplierKode
    ? await db.supplier.findUnique({ where: { kode: activeSupplierKode } })
    : null;

  const history = activeSupplierKode
    ? await db.historiHutang.findMany({
        where: { kodeSupplier: activeSupplierKode },
        orderBy: { tgl: 'asc' },
      })
    : [];

  let runningSaldo = 0;
  const ledgerRows = history.map((h) => {
    // Untuk hutang: kredit = menambah hutang (tagihan baru), debet = mengurangi hutang (pembayaran/retur)
    runningSaldo += Number(h.kredit) - Number(h.debet);
    return {
      ...h,
      saldo: runningSaldo,
    };
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kartu Hutang Supplier</h1>
          <p className="page-desc">
            Buku besar mutasi kredit (tagihan pembelian) dan debet (pembayaran/retur) per supplier
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
            <Briefcase size={18} style={{ color: 'var(--accent-primary)' }} />
            <select
              name="supplier"
              defaultValue={activeSupplierKode}
              className="form-select"
              style={{ maxWidth: '400px' }}
            >
              {suppliers.map((s) => (
                <option key={s.kode} value={s.kode}>
                  {s.kode} - {s.nama}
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

      {supplier && (
        <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{supplier.nama}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Kode: {supplier.kode} • NPWP: {supplier.npwp || '-'}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Saldo Hutang Saat Ini</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
              {formatRupiah(runningSaldo)}
            </div>
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>No. Bukti Transaksi</th>
              <th>Jenis Transaksi</th>
              <th>Keterangan</th>
              <th style={{ textAlign: 'right' }}>Kredit (Tagihan Baru)</th>
              <th style={{ textAlign: 'right' }}>Debet (Bayar/Retur)</th>
              <th style={{ textAlign: 'right' }}>Saldo Akhir</th>
            </tr>
          </thead>
          <tbody>
            {ledgerRows.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileSpreadsheet size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada mutasi hutang untuk supplier ini.</div>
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
                    {Number(r.kredit) > 0 ? formatRupiah(Number(r.kredit)) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
                    {Number(r.debet) > 0 ? formatRupiah(Number(r.debet)) : '-'}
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

