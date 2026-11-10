import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah, formatNumber } from '@/lib/format';
import { Package, Warehouse, Search, ArrowUpRight, AlertCircle } from 'lucide-react';

export default async function InventoriStokPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; gudang?: string }>;
}) {
  const { q, gudang: selectedGudang } = await searchParams;

  const [gudangList, items] = await Promise.all([
    db.gudang.findMany({
      orderBy: { kode: 'asc' },
      select: { kode: true, nama: true },
    }),
    db.item.findMany({
      where: {
        aktif: true,
        ...(q
          ? {
              OR: [
                { kode: { contains: q, mode: 'insensitive' } },
                { nama: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        stok: {
          where: selectedGudang ? { kodeGudang: selectedGudang } : undefined,
          include: { gudang: true },
        },
      },
      orderBy: { kode: 'asc' },
    }),
  ]);

  // Hitung agregasi per item
  const rows = items.map((item) => {
    const totalQty = item.stok.reduce((acc, s) => acc + Number(s.qty), 0);
    const totalNilai = item.stok.reduce((acc, s) => acc + Number(s.nilai), 0);
    const hppRata = totalQty > 0 ? totalNilai / totalQty : 0;
    const tipe = item.isJasa ? 'Jasa' : item.isInventory ? 'Barang' : 'Non-Stok';

    return {
      kode: item.kode,
      nama: item.nama,
      tipe,
      satuan: item.satuan,
      minStok: 0,
      maxStok: 0,
      totalQty,
      hppRata,
      totalNilai,
      breakdown: item.stok.map((s) => ({
        gudang: s.gudang.nama,
        kodeGudang: s.kodeGudang,
        qty: Number(s.qty),
        nilai: Number(s.nilai),
      })),
    };
  });

  const grandTotalNilai = rows.reduce((acc, r) => acc + r.totalNilai, 0);
  const totalItemCount = rows.length;
  const itemsBelowMin = rows.filter((r) => r.minStok > 0 && r.totalQty <= r.minStok).length;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Posisi Stok & Nilai Inventori</h1>
          <p className="page-desc">
            Monitoring saldo stok barang, kuantum per gudang, dan valuasi aset persediaan (metode rata-rata tertimbang)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link href="/inventori/kartu-stok" className="btn btn-primary">
            <ArrowUpRight size={16} />
            <span>Kartu Riwayat Mutasi Stok</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Valuasi Nilai Persediaan</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
            {formatRupiah(grandTotalNilai)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Dari {totalItemCount} barang aktif
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Gudang Penyimpanan</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
            {gudangList.length} Gudang
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            {gudangList.map((g) => g.nama).join(', ')}
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem', borderColor: itemsBelowMin > 0 ? '#fbbf24' : undefined }}>
          <div style={{ fontSize: '0.8rem', color: itemsBelowMin > 0 ? '#fbbf24' : 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            {itemsBelowMin > 0 && <AlertCircle size={14} />}
            <span>Status Ketersediaan</span>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: itemsBelowMin > 0 ? '#fbbf24' : 'var(--success)', marginTop: '0.25rem' }}>
            {itemsBelowMin > 0 ? `${itemsBelowMin} Barang Menipis` : 'Stok Terkendali'}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Di bawah batas minimum persediaan
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari kode atau nama barang..."
              className="form-input"
              style={{ paddingLeft: '2.5rem' }}
            />
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Warehouse size={16} style={{ color: 'var(--text-muted)' }} />
            <select
              name="gudang"
              defaultValue={selectedGudang || ''}
              className="form-select"
              style={{ minWidth: '180px' }}
            >
              <option value="">Semua Gudang</option>
              {gudangList.map((g) => (
                <option key={g.kode} value={g.kode}>
                  {g.nama} ({g.kode})
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-secondary">
            Filter
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode Barang</th>
              <th>Nama Barang</th>
              <th style={{ textAlign: 'center' }}>Satuan</th>
              <th style={{ textAlign: 'right' }}>Total Qty</th>
              <th>Rincian Gudang</th>
              <th style={{ textAlign: 'right' }}>HPP Rata-rata (Rp)</th>
              <th style={{ textAlign: 'right' }}>Total Valuasi (Rp)</th>
              <th style={{ textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                  <Package size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                  <div>Tidak ada data barang yang ditemukan.</div>
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const isUnderMin = r.minStok > 0 && r.totalQty <= r.minStok;
                return (
                  <tr key={r.kode}>
                    <td>
                      <Link
                        href={`/inventori/kartu-stok?item=${r.kode}`}
                        style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}
                      >
                        {r.kode}
                      </Link>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.nama}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Tipe: {r.tipe} {r.minStok > 0 ? `• Min Stok: ${formatNumber(r.minStok)}` : ''}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="badge badge-neutral">{r.satuan}</span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                      <span style={{ color: isUnderMin ? 'var(--danger)' : undefined }}>
                        {formatNumber(r.totalQty)}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        {r.breakdown.length === 0 ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>0 unit</span>
                        ) : (
                          r.breakdown.map((b) => (
                            <span
                              key={b.kodeGudang}
                              className="badge badge-neutral"
                              style={{ fontSize: '0.7rem' }}
                              title={`${b.gudang}: ${formatNumber(b.qty)} ${r.satuan}`}
                            >
                              {b.kodeGudang}: {formatNumber(b.qty)}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {formatRupiah(r.hppRata)}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--success)' }}>
                      {formatRupiah(r.totalNilai)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <Link
                        href={`/inventori/kartu-stok?item=${r.kode}${selectedGudang ? `&gudang=${selectedGudang}` : ''}`}
                        className="btn btn-secondary btn-sm"
                        title="Buka Kartu Stok"
                      >
                        Kartu Stok
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr style={{ fontWeight: 800, background: 'var(--bg-card-hover)' }}>
                <td colSpan={6} style={{ textAlign: 'right' }}>
                  TOTAL VALUASI PERSEDIAAN
                </td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace', color: 'var(--accent-primary)', fontSize: '1rem' }}>
                  {formatRupiah(grandTotalNilai)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
