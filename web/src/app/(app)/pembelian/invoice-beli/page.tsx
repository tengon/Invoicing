import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileText, Plus, Search } from 'lucide-react';

export default async function InvoiceBeliListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const whereClause: Prisma.InvoiceBeliWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noInvoice: { contains: q, mode: 'insensitive' } },
      { noInvoiceSupplier: { contains: q, mode: 'insensitive' } },
      { supplier: { nama: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const list = await db.invoiceBeli.findMany({
    where: whereClause,
    orderBy: { tglInvoice: 'desc' },
    include: { supplier: true },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoice Pembelian (Tagihan Supplier)</h1>
          <p className="page-desc">
            Pencatatan tagihan pembelian dari supplier, PPN Masukan, dan pencatatan saldo hutang dagang
          </p>
        </div>
        <Link href="/pembelian/invoice-beli/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Input Invoice Pembelian</span>
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. Invoice, No. Tagihan Supplier, atau Nama Supplier..."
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
              <th>No. Bukti</th>
              <th>Tanggal</th>
              <th>Jatuh Tempo</th>
              <th>Supplier</th>
              <th>No. Inv Supplier</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'right' }}>Total Hutang</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileText size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Belum ada data Invoice Pembelian. Klik tombol &ldquo;Input Invoice Pembelian&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              list.map((inv) => (
                <tr key={inv.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>{inv.noInvoice}</td>
                  <td>{formatDate(inv.tglInvoice)}</td>
                  <td>{formatDate(inv.tglJatuhTempo)}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{inv.supplier.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{inv.supplier.kode}</div>
                  </td>
                  <td>{inv.noInvoiceSupplier || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(inv.dpp))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(inv.ppn))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                    {formatRupiah(Number(inv.total))}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {inv.isPaid ? (
                      <span className="badge badge-success">Lunas</span>
                    ) : Number(inv.akumBayar) > 0 ? (
                      <span className="badge badge-info">Dibayar {formatRupiah(Number(inv.akumBayar))}</span>
                    ) : (
                      <span className="badge badge-warning">Belum Lunas</span>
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

