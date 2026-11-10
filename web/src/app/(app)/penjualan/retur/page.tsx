import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { Undo2, Plus, Search } from 'lucide-react';

export default async function ReturPenjualanListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const whereClause: Prisma.ReturJualWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noRetur: { contains: q, mode: 'insensitive' } },
      { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
      { noFakturPajak: { contains: q, mode: 'insensitive' } },
    ];
  }

  const list = await db.returJual.findMany({
    where: whereClause,
    orderBy: { tglRetur: 'desc' },
    include: {
      pelanggan: true,
      gudang: true,
      invoice: { select: { id: true, noInvoice: true } },
      details: { select: { id: true, qty: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Retur Penjualan</h1>
          <p className="page-desc">
            Pencatatan pengembalian barang dari pelanggan, pemulihan stok gudang, dan pengurangan saldo piutang
          </p>
        </div>
        <Link href="/penjualan/retur/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Retur Penjualan</span>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. Retur, Nama Pelanggan, atau No. Faktur Pajak..."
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
              <th>No. Retur</th>
              <th>Tanggal</th>
              <th>Pelanggan</th>
              <th>Invoice Terkait</th>
              <th>Gudang</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'right' }}>Total Retur</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Undo2 size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Retur Penjualan. Klik tombol &ldquo;Buat Retur Penjualan&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              list.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>
                    {r.noRetur}
                  </td>
                  <td>{formatDate(r.tglRetur)}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{r.pelanggan.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.pelanggan.kode}</div>
                  </td>
                  <td>
                    {r.invoice ? (
                      <Link href={`/penjualan/invoice/${r.invoice.id}`} style={{ color: 'var(--accent-primary)' }}>
                        {r.invoice.noInvoice}
                      </Link>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    <span className="badge badge-neutral">{r.gudang.nama}</span>
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(r.dpp))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(r.ppn))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--danger)' }}>
                    {formatRupiah(Number(r.total))}
                  </td>
                  <td>{r.keterangan || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

