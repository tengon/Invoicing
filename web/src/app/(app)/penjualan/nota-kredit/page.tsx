import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileMinus2, Plus, Search } from 'lucide-react';

export default async function NotaKreditListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const whereClause: Prisma.NotaKreditWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noNk: { contains: q, mode: 'insensitive' } },
      { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
      { keterangan: { contains: q, mode: 'insensitive' } },
    ];
  }

  const list = await db.notaKredit.findMany({
    where: whereClause,
    orderBy: { tglNk: 'desc' },
    include: {
      pelanggan: true,
      invoice: { select: { id: true, noInvoice: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nota Kredit (Credit Note)</h1>
          <p className="page-desc">
            Pencatatan potongan/pengurangan piutang pelanggan di luar retur fisik barang
          </p>
        </div>
        <Link href="/penjualan/nota-kredit/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Nota Kredit Baru</span>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. Nota Kredit, Pelanggan, atau Keterangan..."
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

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>No. Nota Kredit</th>
              <th>Tanggal</th>
              <th>Pelanggan</th>
              <th>Invoice Terkait</th>
              <th>Keterangan</th>
              <th style={{ textAlign: 'right' }}>Nilai (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileMinus2 size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Nota Kredit. Klik tombol &ldquo;Buat Nota Kredit Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              list.map((nk) => (
                <tr key={nk.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>{nk.noNk}</td>
                  <td>{formatDate(nk.tglNk)}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{nk.pelanggan.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{nk.pelanggan.kode}</div>
                  </td>
                  <td>
                    {nk.invoice ? (
                      <Link href={`/penjualan/invoice/${nk.invoice.id}`} style={{ color: 'var(--accent-primary)' }}>
                        {nk.invoice.noInvoice}
                      </Link>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>{nk.keterangan || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--success)' }}>
                    {formatRupiah(Number(nk.nilai))}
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

