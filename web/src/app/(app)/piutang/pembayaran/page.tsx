import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { Wallet, Plus, Search } from 'lucide-react';

export default async function PembayaranPiutangListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const whereClause: Prisma.PembayaranPiutangWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noBukti: { contains: q, mode: 'insensitive' } },
      { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
      { noGiro: { contains: q, mode: 'insensitive' } },
    ];
  }

  const list = await db.pembayaranPiutang.findMany({
    where: whereClause,
    orderBy: { tglBukti: 'desc' },
    include: {
      pelanggan: true,
      details: {
        include: {
          invoice: { select: { id: true, noInvoice: true } },
        },
      },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pembayaran Piutang Pelanggan</h1>
          <p className="page-desc">
            Pencatatan penerimaan pelunasan invoice melalui Kas, Transfer Bank, atau Cek/Giro
          </p>
        </div>
        <Link href="/piutang/pembayaran/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Input Pembayaran Baru</span>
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
              placeholder="Cari No. Bukti Bayar, Pelanggan, atau No. Giro..."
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
              <th>No. Bukti Bayar</th>
              <th>Tanggal</th>
              <th>Pelanggan</th>
              <th>Metode Bayar</th>
              <th>No. Giro / Ref</th>
              <th style={{ textAlign: 'right' }}>Total Bayar (Rp)</th>
              <th style={{ textAlign: 'right' }}>Potongan (Rp)</th>
              <th style={{ textAlign: 'center' }}>Invoice Dilunasi</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Wallet size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data pembayaran piutang. Klik tombol &ldquo;Input Pembayaran Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              list.map((p) => {
                const totalPotongan = p.details.reduce((sum, d) => sum + Number(d.nilaiPotongan), 0);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link
                        href={`/piutang/pembayaran/${p.id}`}
                        style={{ fontWeight: 600, color: 'var(--accent-primary)' }}
                      >
                        {p.noBukti}
                      </Link>
                    </td>
                    <td>{formatDate(p.tglBukti)}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.pelanggan.nama}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.pelanggan.kode}</div>
                    </td>
                    <td>
                      <span className="badge badge-info">{p.metodeBayar}</span>
                    </td>
                    <td>{p.noGiro || p.noRef || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--success)' }}>
                      {formatRupiah(Number(p.jumlahBayar))}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {totalPotongan > 0 ? formatRupiah(totalPotongan) : '-'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {p.details.map((d) => (
                          <span key={d.id} className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                            {d.invoice.noInvoice}
                          </span>
                        ))}
                      </div>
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
