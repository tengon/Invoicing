import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { Download, AlertCircle, FileSpreadsheet, Building, Package, CheckCircle2 } from 'lucide-react';

export default async function EfakturExportPage({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string; masa?: string }>;
}) {
  const params = await searchParams;
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const tahun = Number(params.tahun) || currentYear;
  const masa = Number(params.masa) || currentMonth;

  const startDate = new Date(tahun, masa - 1, 1);
  const endDate = new Date(tahun, masa, 0, 23, 59, 59, 999);

  const [fakturList, totalCustomer, totalItem] = await Promise.all([
    db.fakturPajak.findMany({
      where: {
        tglFaktur: {
          gte: startDate,
          lte: endDate,
        },
        isBatal: false,
      },
      include: {
        pelanggan: true,
        details: true,
        invoice: { select: { noInvoice: true } },
      },
      orderBy: { noFaktur: 'asc' },
    }),
    db.pelanggan.count({ where: { aktif: true } }),
    db.item.count({ where: { aktif: true } }),
  ]);

  const totalDpp = fakturList.reduce((acc, f) => acc + Number(f.dpp), 0);
  const totalPpn = fakturList.reduce((acc, f) => acc + Number(f.ppn), 0);

  const bulanList = [
    { no: 1, nama: 'Januari' },
    { no: 2, nama: 'Februari' },
    { no: 3, nama: 'Maret' },
    { no: 4, nama: 'April' },
    { no: 5, nama: 'Mei' },
    { no: 6, nama: 'Juni' },
    { no: 7, nama: 'Juli' },
    { no: 8, nama: 'Agustus' },
    { no: 9, nama: 'September' },
    { no: 10, nama: 'Oktober' },
    { no: 11, nama: 'November' },
    { no: 12, nama: 'Desember' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ekspor e-Faktur Pajak DJP</h1>
          <p className="page-desc">
            Unduh data faktur pajak keluaran, lawan transaksi, dan barang/jasa dalam format CSV resmi DJP
          </p>
        </div>
      </div>

      {/* Grid Download Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        {/* Card 1: Faktur Pajak Keluaran (FK + OF) */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <FileSpreadsheet size={20} style={{ color: 'var(--accent-primary)' }} />
              <h2 className="card-title">Faktur Pajak Keluaran (FK + OF)</h2>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              File CSV transaksi faktur keluaran beserta rincian barang/jasa pada Masa {masa} Tahun {tahun}.
            </p>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'monospace' }}>
              {fakturList.length} Dokumen ({formatRupiah(totalPpn)} PPN)
            </div>
          </div>
          <div style={{ marginTop: '1.25rem' }}>
            <a
              href={`/api/efaktur/faktur-keluaran?tahun=${tahun}&bulan=${masa}`}
              download
              className={`btn btn-primary ${fakturList.length === 0 ? 'disabled' : ''}`}
              style={{ width: '100%', justifyContent: 'center', pointerEvents: fakturList.length === 0 ? 'none' : 'auto', opacity: fakturList.length === 0 ? 0.6 : 1 }}
            >
              <Download size={16} />
              <span>Unduh CSV Faktur Keluaran</span>
            </a>
          </div>
        </div>

        {/* Card 2: Lawan Transaksi (LT) */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Building size={20} style={{ color: '#38bdf8' }} />
              <h2 className="card-title">Lawan Transaksi / WP (LT)</h2>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              File CSV referensi profil lawan transaksi pembeli untuk diimpor ke master data e-Faktur.
            </p>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8', fontFamily: 'monospace' }}>
              {totalCustomer} Pelanggan Terdaftar
            </div>
          </div>
          <div style={{ marginTop: '1.25rem' }}>
            <a
              href="/api/efaktur/lawan-transaksi"
              download
              className="btn btn-secondary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <Download size={16} />
              <span>Unduh CSV Lawan Transaksi</span>
            </a>
          </div>
        </div>

        {/* Card 3: Barang / Jasa (OB) */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Package size={20} style={{ color: '#34d399' }} />
              <h2 className="card-title">Referensi Barang / Jasa (OB)</h2>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              File CSV master barang dan jasa untuk mempercepat perekaman objek pajak di e-Faktur DJP.
            </p>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#34d399', fontFamily: 'monospace' }}>
              {totalItem} Barang/Jasa Aktif
            </div>
          </div>
          <div style={{ marginTop: '1.25rem' }}>
            <a
              href="/api/efaktur/barang-jasa"
              download
              className="btn btn-secondary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <Download size={16} />
              <span>Unduh CSV Barang / Jasa</span>
            </a>
          </div>
        </div>
      </div>

      {/* Filter Masa & Tahun */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Masa Pajak:</span>
            <select name="masa" defaultValue={masa} className="form-select" style={{ minWidth: '160px' }}>
              {bulanList.map((b) => (
                <option key={b.no} value={b.no}>
                  Masa {b.no} - {b.nama}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Tahun:</span>
            <input
              type="number"
              name="tahun"
              defaultValue={tahun}
              min="2020"
              max="2035"
              className="form-input"
              style={{ width: '100px' }}
            />
          </div>

          <button type="submit" className="btn btn-secondary">
            Filter Masa Pajak
          </button>
        </form>
      </div>

      {/* Preview Table Faktur Pajak */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">
            Daftar Faktur Pajak Masa {masa} / {tahun} ({fakturList.length} Faktur)
          </h2>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Total DPP: <strong>{formatRupiah(totalDpp)}</strong> • Total PPN: <strong>{formatRupiah(totalPpn)}</strong>
          </div>
        </div>

        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>No. Faktur Pajak</th>
                <th>Tanggal</th>
                <th>Nama Lawan Transaksi</th>
                <th>NPWP</th>
                <th>No. Invoice</th>
                <th style={{ textAlign: 'right' }}>DPP (Rp)</th>
                <th style={{ textAlign: 'right' }}>PPN (Rp)</th>
                <th style={{ textAlign: 'center' }}>Item</th>
              </tr>
            </thead>
            <tbody>
              {fakturList.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                    <AlertCircle size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                    <div>Tidak ada Faktur Pajak Keluaran untuk Masa Pajak {masa}/{tahun}.</div>
                  </td>
                </tr>
              ) : (
                fakturList.map((fp) => (
                  <tr key={fp.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}>
                      {fp.noFaktur}
                    </td>
                    <td>{formatDate(fp.tglFaktur)}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{fp.pelanggan.namaWp || fp.pelanggan.nama}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                      {fp.pelanggan.npwp || '-'}
                    </td>
                    <td style={{ fontFamily: 'monospace' }}>
                      {fp.invoice?.noInvoice || fp.referensi || '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {formatRupiah(Number(fp.dpp))}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--success)' }}>
                      {formatRupiah(Number(fp.ppn))}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="badge badge-neutral">{fp.details.length}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guide Info */}
      <div
        style={{
          padding: '1.25rem',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(59, 130, 246, 0.08)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          fontSize: '0.875rem',
          color: 'var(--text-secondary)',
          display: 'flex',
          gap: '1rem',
        }}
      >
        <CheckCircle2 size={24} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>Alur Ekspor ke Aplikasi DJP e-Faktur:</strong>
          <ol style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', lineHeight: '1.6' }}>
            <li>Unduh file CSV Faktur Pajak Keluaran pada tombol di atas.</li>
            <li>Buka aplikasi e-Faktur resmi dari Direktorat Jenderal Pajak (DJP).</li>
            <li>Masuk ke menu <strong>Faktur &gt; Pajak Keluaran &gt; Impor</strong>.</li>
            <li>Pilih file CSV yang baru diunduh, lalu klik <strong>Proses Impor</strong>.</li>
            <li>Faktur pajak akan otomatis terekam lengkap dengan DPP, PPN, dan detail seluruh barang/jasa tanpa perlu input manual satu per satu.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
