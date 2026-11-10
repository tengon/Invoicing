import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import {
  ArrowLeft,
  Printer,
  FileText,
  Truck,
  Building,
  Calendar,
  FileCheck2,
  AlertCircle,
} from 'lucide-react';
import { autoCreateInvoiceFromSjAction } from '../actions';

export default async function SuratJalanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sjId = Number(id);
  if (isNaN(sjId)) notFound();

  const sj = await db.suratJalan.findUnique({
    where: { id: sjId },
    include: {
      pelanggan: true,
      gudang: true,
      so: true,
      invoice: true,
      details: {
        include: { item: true },
        orderBy: { noUrut: 'asc' },
      },
    },
  });

  if (!sj) notFound();

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/surat-jalan" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h1 className="page-title">{sj.noSj}</h1>
              {sj.invoice ? (
                <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <FileCheck2 size={12} /> Sudah Ditagih (Inv: {sj.invoice.noInvoice})
                </span>
              ) : (
                <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> Belum Ada Invoice
                </span>
              )}
            </div>
            <p className="page-desc">
              Surat Jalan tertanggal {formatDate(sj.tglSj)} untuk {sj.pelanggan.nama}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link
            href={`/print/surat-jalan/${sj.id}`}
            target="_blank"
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Printer size={16} />
            <span>Cetak Surat Jalan</span>
          </Link>

          {!sj.invoice ? (
            <form
              action={async () => {
                'use server';
                const res = await autoCreateInvoiceFromSjAction(sj.id);
                if (res.success && res.invoiceId) {
                  redirect(`/penjualan/invoice/${res.invoiceId}`);
                }
              }}
            >
              <button
                type="submit"
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <FileText size={16} />
                <span>Auto Create Invoice</span>
              </button>
            </form>
          ) : (
            <Link
              href={`/penjualan/invoice/${sj.invoice.id}`}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <FileText size={16} />
              <span>Lihat Invoice ({sj.invoice.noInvoice})</span>
            </Link>
          )}
        </div>
      </div>

      {/* Info Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        {/* Customer & Tujuan */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Pelanggan & Tujuan Kirim</h2>
          </div>
          <div className="card-body">
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>{sj.pelanggan.nama}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Kode: {sj.pelanggan.kode} {sj.pelanggan.npwp ? `• NPWP: ${sj.pelanggan.npwp}` : ''}
            </div>

            <div style={{ fontSize: '0.85rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Alamat Bongkar:</div>
              <div style={{ color: 'var(--text-primary)' }}>{sj.alamatKirim || sj.pelanggan.alamat || '-'}</div>
            </div>
          </div>
        </div>

        {/* Ekspedisi & Kendaraan */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Truck size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Pengiriman & Logistik</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Gudang Pengeluaran</span>
              <span style={{ fontWeight: 600 }}>{sj.gudang.nama} ({sj.gudang.kode})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>No. Kendaraan</span>
              <span style={{ fontWeight: 600, fontFamily: 'monospace' }}>{sj.noKendaraan || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Cara Pengiriman</span>
              <span>{sj.caraKirim || 'Internal / Kurir'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>No. PO Pelanggan</span>
              <span style={{ fontWeight: 500 }}>{sj.noPoPelanggan || '-'}</span>
            </div>
            {sj.so && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Berdasarkan SO</span>
                <Link href={`/penjualan/sales-order/${sj.so.id}`} style={{ color: 'var(--accent-primary)', fontWeight: 500 }}>
                  {sj.so.noSo}
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Status Tagihan */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Status Penagihan</h2>
          </div>
          <div className="card-body" style={{ fontSize: '0.875rem' }}>
            {sj.invoice ? (
              <div>
                <div style={{ color: 'var(--success)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  ✓ Tagihan sudah dibuat:
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  <Link href={`/penjualan/invoice/${sj.invoice.id}`} style={{ color: 'var(--accent-primary)' }}>
                    {sj.invoice.noInvoice}
                  </Link>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Tanggal Invoice: {formatDate(sj.invoice.tglInvoice)}
                </div>
              </div>
            ) : (
              <div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                  Surat Jalan ini belum diterbitkan Invoice penagihannya. Klik tombol <strong>Auto Create Invoice</strong> di atas untuk membuat tagihan otomatis.
                </p>
              </div>
            )}

            {sj.keterangan && (
              <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <strong>Catatan:</strong> {sj.keterangan}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">Daftar Barang yang Diserahkan</h2>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>#</th>
                <th>Kode Barang</th>
                <th>Nama Barang & Spesifikasi</th>
                <th>Satuan</th>
                <th style={{ textAlign: 'right' }}>Kuantum Terkirim</th>
                <th style={{ textAlign: 'right' }}>Kuantum Tertagih</th>
              </tr>
            </thead>
            <tbody>
              {sj.details.map((d, idx) => (
                <tr key={d.id}>
                  <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{d.kodeItem}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{d.item.nama}</div>
                    {d.keterangan && d.keterangan !== d.item.nama && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.keterangan}</div>
                    )}
                  </td>
                  <td>{d.satuan || d.item.satuan}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '1rem' }}>
                    {Number(d.qty)}
                  </td>
                  <td style={{ textAlign: 'right', color: Number(d.qtyTertagih) > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
                    {Number(d.qtyTertagih)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
