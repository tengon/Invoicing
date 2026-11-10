import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileCheck2, Search, Download } from 'lucide-react';

export default async function FakturPajakListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const fakturs = await db.fakturPajak.findMany({
    where: q
      ? {
          OR: [
            { noFaktur: { contains: q, mode: 'insensitive' } },
            { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
            { invoice: { noInvoice: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : undefined,
    orderBy: { tglFaktur: 'desc' },
    include: {
      pelanggan: true,
      invoice: true,
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faktur Pajak Keluaran</h1>
          <p className="page-desc">
            Administrasi nomor seri faktur pajak (NSFP), kode transaksi 01-09, dan persiapan ekspor e-Faktur
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link href="/pajak/efaktur" className="btn btn-primary">
            <Download size={16} />
            <span>Ekspor e-Faktur CSV</span>
          </Link>
          <Link href="/master/nsfp" className="btn btn-secondary">
            <span>Kelola NSFP</span>
          </Link>
        </div>
      </div>

      {/* Filter / Search */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. Faktur Pajak, Pelanggan, atau No. Invoice..."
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
          <button type="submit" className="btn btn-secondary">
            Cari
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. Faktur Pajak</th>
              <th>Tanggal</th>
              <th>No. Invoice</th>
              <th>Nama Pembeli / Wajib Pajak</th>
              <th>NPWP</th>
              <th style={{ textAlign: 'center' }}>Kode Transaksi</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {fakturs.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileCheck2 size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada Faktur Pajak yang diterbitkan. Faktur pajak dibuat otomatis saat invoice diterbitkan atau melalui menu Invoice.</div>
                </td>
              </tr>
            ) : (
              fakturs.map((fp) => (
                <tr key={fp.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
                    {fp.noFaktur}
                  </td>
                  <td>{formatDate(fp.tglFaktur)}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    {fp.invoice ? (
                      <Link href={`/penjualan/invoice/${fp.invoice.id}`} style={{ textDecoration: 'underline' }}>
                        {fp.invoice.noInvoice}
                      </Link>
                    ) : '-'}
                  </td>
                  <td>{fp.pelanggan.namaWp || fp.pelanggan.nama}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.815rem' }}>
                    {fp.pelanggan.npwp || '-'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="badge badge-info">{fp.kodeTransaksi}</span>
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {formatRupiah(Number(fp.dpp))}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-success)' }}>
                    {formatRupiah(Number(fp.ppn))}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {fp.isBatal ? (
                      <span className="badge badge-danger">Batal</span>
                    ) : fp.kodeStatus === '1' ? (
                      <span className="badge badge-warning">Pengganti</span>
                    ) : (
                      <span className="badge badge-success">Normal</span>
                    )}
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
