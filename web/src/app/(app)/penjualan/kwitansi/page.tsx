import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { Receipt, Plus, Search } from 'lucide-react';

export default async function KwitansiListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const whereClause: Prisma.KwitansiWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noKwitansi: { contains: q, mode: 'insensitive' } },
      { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
      { untukPembayaran: { contains: q, mode: 'insensitive' } },
    ];
  }

  const kwitansis = await db.kwitansi.findMany({
    where: whereClause,
    orderBy: { tglKwitansi: 'desc' },
    include: {
      pelanggan: true,
      invoice: { select: { id: true, noInvoice: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kwitansi Penerimaan Pembayaran</h1>
          <p className="page-desc">
            Tanda bukti pembayaran tagihan pelanggan dengan konversi terbilang otomatis dan catatan rekening
          </p>
        </div>
        <Link href="/penjualan/kwitansi/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Kwitansi Baru</span>
        </Link>
      </div>

      {/* Filter / Search Bar */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. Kwitansi, Pelanggan, atau Keterangan Pembayaran..."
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
              <th>No. Kwitansi</th>
              <th>Tanggal</th>
              <th>Telah Diterima Dari</th>
              <th>Untuk Pembayaran</th>
              <th>No. Invoice</th>
              <th style={{ textAlign: 'right' }}>Jumlah (Rp)</th>
              <th style={{ textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {kwitansis.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Receipt size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data Kwitansi. Klik tombol &ldquo;Buat Kwitansi Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              kwitansis.map((kwt) => (
                <tr key={kwt.id}>
                  <td>
                    <Link
                      href={`/penjualan/kwitansi/${kwt.id}`}
                      style={{ fontWeight: 600, color: 'var(--accent-primary)' }}
                    >
                      {kwt.noKwitansi}
                    </Link>
                  </td>
                  <td>{formatDate(kwt.tglKwitansi)}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{kwt.pelanggan.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{kwt.pelanggan.kode}</div>
                  </td>
                  <td style={{ maxWidth: '300px' }}>
                    <div style={{ fontSize: '0.85rem', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {kwt.untukPembayaran}
                    </div>
                  </td>
                  <td>
                    {kwt.invoice ? (
                      <Link
                        href={`/penjualan/invoice/${kwt.invoice.id}`}
                        style={{ color: 'var(--accent-primary)', fontSize: '0.85rem' }}
                      >
                        {kwt.invoice.noInvoice}
                      </Link>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>-</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem' }}>
                    {formatRupiah(Number(kwt.nilai))}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <Link
                      href={`/print/kwitansi/${kwt.id}`}
                      target="_blank"
                      className="btn btn-secondary btn-sm"
                    >
                      Cetak
                    </Link>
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
