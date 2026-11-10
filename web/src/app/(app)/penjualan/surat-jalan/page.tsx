import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Truck, Plus, Search, FileCheck, AlertCircle } from 'lucide-react';

export default async function SuratJalanListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;

  const whereClause: Prisma.SuratJalanWhereInput = {};
  if (q) {
    whereClause.OR = [
      { noSj: { contains: q, mode: 'insensitive' } },
      { pelanggan: { nama: { contains: q, mode: 'insensitive' } } },
      { noPoPelanggan: { contains: q, mode: 'insensitive' } },
      { noKendaraan: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (status === 'invoiced') {
    whereClause.invoiceId = { not: null };
  } else if (status === 'uninvoiced') {
    whereClause.invoiceId = null;
  }

  const suratJalans = await db.suratJalan.findMany({
    where: whereClause,
    orderBy: { tglSj: 'desc' },
    include: {
      pelanggan: true,
      gudang: true,
      invoice: { select: { id: true, noInvoice: true } },
      so: { select: { id: true, noSo: true } },
      details: { select: { id: true, qty: true } },
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Surat Jalan (Pengiriman Barang)</h1>
          <p className="page-desc">
            Dokumen pengantar barang resmi, tracking nomor kendaraan, dan integrasi penagihan Invoice
          </p>
        </div>
        <Link href="/penjualan/surat-jalan/baru" className="btn btn-primary">
          <Plus size={16} />
          <span>Buat Surat Jalan Baru</span>
        </Link>
      </div>

      {/* Filter / Search Bar */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <form method="GET" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              name="q"
              defaultValue={q || ''}
              placeholder="Cari No. SJ, Pelanggan, No. PO, atau No. Kendaraan..."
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

          <select name="status" defaultValue={status || ''} className="form-select" style={{ width: '180px' }}>
            <option value="">Semua Status Tagihan</option>
            <option value="uninvoiced">Belum Ditagihkan (Open)</option>
            <option value="invoiced">Sudah Ada Invoice</option>
          </select>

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
              <th>No. Surat Jalan</th>
              <th>Tanggal</th>
              <th>Pelanggan</th>
              <th>Gudang</th>
              <th>No. Kendaraan</th>
              <th>Sales Order</th>
              <th style={{ textAlign: 'center' }}>Total Item</th>
              <th>Invoice Tagihan</th>
              <th style={{ textAlign: 'center' }}>Status Tagih</th>
            </tr>
          </thead>
          <tbody>
            {suratJalans.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  <Truck size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.4 }} />
                  <div>Tidak ada data Surat Jalan. Klik tombol &ldquo;Buat Surat Jalan Baru&rdquo; untuk memulai.</div>
                </td>
              </tr>
            ) : (
              suratJalans.map((sj) => {
                const totalQty = sj.details.reduce((acc, it) => acc + Number(it.qty), 0);
                return (
                  <tr key={sj.id}>
                    <td>
                      <Link
                        href={`/penjualan/surat-jalan/${sj.id}`}
                        style={{ fontWeight: 600, color: 'var(--accent-primary)' }}
                      >
                        {sj.noSj}
                      </Link>
                    </td>
                    <td>{formatDate(sj.tglSj)}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{sj.pelanggan.nama}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sj.pelanggan.kode}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral" style={{ fontSize: '0.75rem' }}>
                        {sj.gudang.nama}
                      </span>
                    </td>
                    <td>{sj.noKendaraan || '-'}</td>
                    <td>
                      {sj.so ? (
                        <Link
                          href={`/penjualan/sales-order/${sj.so.id}`}
                          style={{ color: 'var(--accent-primary)', fontSize: '0.85rem' }}
                        >
                          {sj.so.noSo}
                        </Link>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>-</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{totalQty}</td>
                    <td>
                      {sj.invoice ? (
                        <Link
                          href={`/penjualan/invoice/${sj.invoice.id}`}
                          style={{ color: 'var(--success)', fontWeight: 500 }}
                        >
                          {sj.invoice.noInvoice}
                        </Link>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Belum terbit</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {sj.invoice ? (
                        <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <FileCheck size={12} /> Tertagih
                        </span>
                      ) : (
                        <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <AlertCircle size={12} /> Belum Ditagih
                        </span>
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
