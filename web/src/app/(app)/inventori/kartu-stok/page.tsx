import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah, formatDate, formatNumber } from '@/lib/format';
import { Package, Warehouse, Search, ArrowLeft, Layers } from 'lucide-react';

export default async function KartuStokPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string; gudang?: string }>;
}) {
  const { item: selectedItemKode, gudang: selectedGudangKode } = await searchParams;

  const [items, warehouses] = await Promise.all([
    db.item.findMany({
      where: { aktif: true },
      select: { kode: true, nama: true, satuan: true, isInventory: true, isJasa: true },
      orderBy: { kode: 'asc' },
    }),
    db.gudang.findMany({
      select: { kode: true, nama: true },
      orderBy: { kode: 'asc' },
    }),
  ]);

  const activeItemKode = selectedItemKode || (items.length > 0 ? items[0].kode : '');
  const item = items.find((i) => i.kode === activeItemKode) || null;

  const mutations = activeItemKode
    ? await db.kartuItem.findMany({
        where: {
          kodeItem: activeItemKode,
          ...(selectedGudangKode ? { kodeGudang: selectedGudangKode } : {}),
        },
        include: {
          gudang: true,
        },
        orderBy: { tgl: 'asc' },
      })
    : [];

  let runningQty = 0;
  let runningNilai = 0;

  const mutationRows = mutations.map((m) => {
    const masuk = Number(m.qtyMasuk);
    const keluar = Number(m.qtyKeluar);
    const nMasuk = Number(m.nilaiMasuk);
    const nKeluar = Number(m.nilaiKeluar);

    runningQty += masuk - keluar;
    runningNilai += nMasuk - nKeluar;

    return {
      ...m,
      saldoQty: runningQty,
      saldoNilai: runningNilai,
    };
  });

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/inventori" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali ke Stok</span>
          </Link>
          <div>
            <h1 className="page-title">Kartu Riwayat Mutasi Stok</h1>
            <p className="page-desc">
              Kartu persediaan barang mencatat pergerakan masuk (BTB), keluar (Surat Jalan), dan mutasi per gudang
            </p>
          </div>
        </div>
      </div>

      {/* Filter Selector */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '260px' }}>
            <Package size={18} style={{ color: 'var(--accent-primary)' }} />
            <select
              name="item"
              defaultValue={activeItemKode}
              className="form-select"
            >
              {items.map((i) => (
                <option key={i.kode} value={i.kode}>
                  {i.kode} - {i.nama} ({i.satuan})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '200px' }}>
            <Warehouse size={18} style={{ color: 'var(--text-muted)' }} />
            <select
              name="gudang"
              defaultValue={selectedGudangKode || ''}
              className="form-select"
            >
              <option value="">Semua Gudang</option>
              {warehouses.map((w) => (
                <option key={w.kode} value={w.kode}>
                  {w.nama} ({w.kode})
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

      {/* Item Summary Card */}
      {item && (
        <div className="card" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{item.nama}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              Kode: <strong style={{ fontFamily: 'monospace' }}>{item.kode}</strong> • Satuan: {item.satuan} • Tipe: {item.isJasa ? 'Jasa' : 'Barang'}
              {selectedGudangKode ? ` • Filter Gudang: ${selectedGudangKode}` : ' • Seluruh Gudang'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '2rem', textAlign: 'right' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Saldo Kuantum Akhir</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>
                {formatNumber(runningQty)} {item.satuan}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Valuasi Akhir</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'monospace', color: 'var(--success)' }}>
                {formatRupiah(runningNilai)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mutation Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>No. Bukti</th>
              <th>Jenis Mutasi</th>
              <th>Gudang</th>
              <th>Keterangan</th>
              <th style={{ textAlign: 'right' }}>Qty Masuk</th>
              <th style={{ textAlign: 'right' }}>Qty Keluar</th>
              <th style={{ textAlign: 'right' }}>Saldo Qty</th>
              <th style={{ textAlign: 'right' }}>HPP Satuan</th>
              <th style={{ textAlign: 'right' }}>Nilai Mutasi</th>
              <th style={{ textAlign: 'right' }}>Saldo Nilai</th>
            </tr>
          </thead>
          <tbody>
            {mutationRows.length === 0 ? (
              <tr>
                <td colSpan={11} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                  <Layers size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                  <div>Belum ada riwayat mutasi stok untuk barang ini.</div>
                </td>
              </tr>
            ) : (
              mutationRows.map((m, idx) => {
                const isMasuk = Number(m.qtyMasuk) > 0;
                return (
                  <tr key={idx}>
                    <td>{formatDate(m.tgl)}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{m.noBukti}</td>
                    <td>
                      <span className={`badge ${isMasuk ? 'badge-success' : 'badge-neutral'}`}>
                        {m.jenis.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td>{m.gudang.nama}</td>
                    <td>{m.keterangan || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', color: isMasuk ? 'var(--success)' : undefined }}>
                      {Number(m.qtyMasuk) > 0 ? formatNumber(Number(m.qtyMasuk)) : '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', color: !isMasuk ? 'var(--danger)' : undefined }}>
                      {Number(m.qtyKeluar) > 0 ? formatNumber(Number(m.qtyKeluar)) : '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                      {formatNumber(m.saldoQty)}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {Number(m.hpp) > 0 ? formatRupiah(Number(m.hpp)) : '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {isMasuk ? formatRupiah(Number(m.nilaiMasuk)) : `(${formatRupiah(Number(m.nilaiKeluar))})`}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}>
                      {formatRupiah(m.saldoNilai)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
