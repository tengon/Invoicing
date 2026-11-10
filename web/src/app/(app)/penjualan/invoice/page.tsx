import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { FileText, Plus, Search } from 'lucide-react';

export default async function InvoiceListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const invoices = await db.invoice.findMany({
    where: q
      ? {
          OR: [
            { noInvoice: { contains: q, mode: 'insensitive' } },
            { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
            { noPoPelanggan: { contains: q, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { tglInvoice: 'desc' },
    include: {
      pelanggan: true,
      fakturPajak: true,
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoice Penjualan</h1>
          <p className="page-desc">
            Penerbitan dokumen tagihan, perhitungan PPN/PPh22, dan integrasi kartu piutang
          </p>
        </div>
        <Link href="/penjualan/invoice/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Invoice Baru</span>
        </Link>
      </div>

      {/* Filter / Search */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari berdasarkan No. Invoice, Nama Pelanggan, atau No. PO..."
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
              <th>No. Invoice</th>
              <th>Tanggal</th>
              <th>Jatuh Tempo</th>
              <th>Pelanggan</th>
              <th>Faktur Pajak</th>
              <th style={{ textAlign: 'right' }}>DPP</th>
              <th style={{ textAlign: 'right' }}>PPN</th>
              <th style={{ textAlign: 'right' }}>Total Tagihan</th>
              <th style={{ textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <FileText size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data invoice. Klik tombol &ldquo;Buat Invoice Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              invoices.map((inv) => {
                const hasFP = inv.fakturPajak.length > 0;
                return (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                      <Link href={`/penjualan/invoice/${inv.id}`} style={{ color: 'var(--accent-primary)' }}>
                        {inv.noInvoice}
                      </Link>
                    </td>
                    <td>{formatDate(inv.tglInvoice)}</td>
                    <td>{formatDate(inv.tglJatuhTempo)}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.pelanggan.nama}</div>
                      {inv.noPoPelanggan && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          PO: {inv.noPoPelanggan}
                        </div>
                      )}
                    </td>
                    <td>
                      {hasFP ? (
                        <span className="badge badge-success" style={{ fontFamily: 'var(--font-mono)' }}>
                          {inv.fakturPajak[0].noFaktur}
                        </span>
                      ) : inv.isPpn ? (
                        <span className="badge badge-warning">Belum Ada FP</span>
                      ) : (
                        <span className="badge badge-info">Non-PPN</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                      {formatRupiah(Number(inv.dpp))}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                      {formatRupiah(Number(inv.ppn))}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {formatRupiah(Number(inv.total))}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {inv.isPaid ? (
                        <span className="badge badge-success">Lunas</span>
                      ) : Number(inv.akumBayar) > 0 ? (
                        <span className="badge badge-info">
                          Dibayar {formatRupiah(Number(inv.akumBayar))}
                        </span>
                      ) : (
                        <span className="badge badge-warning">Belum Bayar</span>
                      )}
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
