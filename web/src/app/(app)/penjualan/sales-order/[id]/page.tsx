import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import {
  ArrowLeft,
  Printer,
  Truck,
  FileText,
  CheckCircle2,
  Clock,
  Building,
  Calendar,
  Package,
} from 'lucide-react';
import { toggleCloseSalesOrderAction } from '../actions';

export default async function SalesOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const soId = Number(id);
  if (isNaN(soId)) notFound();

  const so = await db.salesOrder.findUnique({
    where: { id: soId },
    include: {
      pelanggan: true,
      details: {
        include: { item: true },
        orderBy: { noUrut: 'asc' },
      },
      suratJalan: {
        orderBy: { tglSj: 'desc' },
      },
      invoices: {
        orderBy: { tglInvoice: 'desc' },
      },
    },
  });

  if (!so) notFound();

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/sales-order" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h1 className="page-title">{so.noSo}</h1>
              {so.isClosed ? (
                <span className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <CheckCircle2 size={12} /> Closed
                </span>
              ) : (
                <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> Open
                </span>
              )}
            </div>
            <p className="page-desc">
              Sales Order tertanggal {formatDate(so.tglSo)} untuk {so.pelanggan.nama}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link
            href={`/print/sales-order/${so.id}`}
            target="_blank"
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Printer size={16} />
            <span>Cetak SO</span>
          </Link>

          {!so.isClosed && (
            <>
              <Link
                href={`/penjualan/surat-jalan/baru?soId=${so.id}`}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Truck size={16} />
                <span>Buat Surat Jalan</span>
              </Link>
              <Link
                href={`/penjualan/invoice/baru?soId=${so.id}`}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <FileText size={16} />
                <span>Buat Invoice</span>
              </Link>
            </>
          )}

          <form
            action={async () => {
              'use server';
              await toggleCloseSalesOrderAction(so.id);
            }}
          >
            <button
              type="submit"
              className="btn btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <CheckCircle2 size={16} />
              <span>{so.isClosed ? 'Buka Status SO' : 'Tutup SO (Close)'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Info Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        {/* Customer & Address */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Pelanggan & Tujuan Kirim</h2>
          </div>
          <div className="card-body">
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>{so.pelanggan.nama}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Kode: {so.pelanggan.kode} {so.pelanggan.npwp ? `• NPWP: ${so.pelanggan.npwp}` : ''}
            </div>

            <div style={{ fontSize: '0.85rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Alamat Pengiriman:</div>
              <div style={{ color: 'var(--text-primary)' }}>{so.alamatKirim || so.pelanggan.alamat || '-'}</div>
            </div>

            {so.caraKirim && (
              <div style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Cara Pengiriman: </span>
                <span style={{ fontWeight: 500 }}>{so.caraKirim}</span>
              </div>
            )}
          </div>
        </div>

        {/* Order Details & PO */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Detail Pesanan</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tanggal SO</span>
              <span style={{ fontWeight: 600 }}>{formatDate(so.tglSo)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Target Kirim</span>
              <span style={{ fontWeight: 500 }}>{formatDate(so.tglKirim)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>No. PO Pelanggan</span>
              <span style={{ fontWeight: 500 }}>{so.noPoPelanggan || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Tanggal PO</span>
              <span>{formatDate(so.tglPo)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Term of Payment</span>
              <span>{so.kodeTop || 'Cash / Default'}</span>
            </div>
            {so.namaPemesan && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Dipesan Oleh</span>
                <span>{so.namaPemesan}</span>
              </div>
            )}
          </div>
        </div>

        {/* Fulfillment Tracking */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Package size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Status Realisasi</h2>
          </div>
          <div className="card-body" style={{ fontSize: '0.875rem' }}>
            <div style={{ marginBottom: '0.75rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Surat Jalan Terbit:</div>
              {so.suratJalan.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Belum ada Surat Jalan</span>
              ) : (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {so.suratJalan.map((sj) => (
                    <Link
                      key={sj.id}
                      href={`/penjualan/surat-jalan/${sj.id}`}
                      className="badge badge-info"
                      style={{ textDecoration: 'none' }}
                    >
                      {sj.noSj}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Invoice Tagihan:</div>
              {so.invoices.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Belum ada Invoice</span>
              ) : (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {so.invoices.map((inv) => (
                    <Link
                      key={inv.id}
                      href={`/penjualan/invoice/${inv.id}`}
                      className="badge badge-success"
                      style={{ textDecoration: 'none' }}
                    >
                      {inv.noInvoice}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">Rincian Barang yang Dipesan</h2>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>#</th>
                <th>Kode Barang</th>
                <th>Nama Barang & Keterangan</th>
                <th>Satuan</th>
                <th style={{ textAlign: 'right' }}>Qty Order</th>
                <th style={{ textAlign: 'right' }}>Qty Terkirim</th>
                <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                <th style={{ textAlign: 'right' }}>Diskon</th>
                <th style={{ textAlign: 'right' }}>Jumlah Net</th>
              </tr>
            </thead>
            <tbody>
              {so.details.map((d, idx) => (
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
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{Number(d.qty)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <span
                      style={{
                        color: Number(d.qtyTerkirim) >= Number(d.qty) ? 'var(--success)' : 'var(--text-secondary)',
                        fontWeight: Number(d.qtyTerkirim) > 0 ? 600 : 400,
                      }}
                    >
                      {Number(d.qtyTerkirim)}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(Number(d.hargaSatuan))}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    {Number(d.diskon) > 0 ? formatRupiah(Number(d.diskon)) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                    {formatRupiah(Number(d.jumlah))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Totals Summary */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
        <div className="card" style={{ width: '100%', maxWidth: '420px' }}>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
              <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.subtotal))}</span>
            </div>
            {Number(so.diskon) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--danger)' }}>
                <span>Diskon Total</span>
                <span style={{ fontFamily: 'monospace' }}>- {formatRupiah(Number(so.diskon))}</span>
              </div>
            )}
            {Number(so.uangMuka) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--accent-primary)' }}>
                <span>Uang Muka (DP)</span>
                <span style={{ fontFamily: 'monospace' }}>- {formatRupiah(Number(so.uangMuka))}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Dasar Pengenaan Pajak (DPP)</span>
              <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.dpp))}</span>
            </div>
            {so.isPpn && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>PPN ({Number(so.tarifPpn)}%)</span>
                <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.ppn))}</span>
              </div>
            )}
            {Number(so.ongkosKirim) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Ongkos Kirim</span>
                <span style={{ fontFamily: 'monospace' }}>{formatRupiah(Number(so.ongkosKirim))}</span>
              </div>
            )}
            <div
              style={{
                borderTop: '2px solid var(--border)',
                paddingTop: '0.75rem',
                marginTop: '0.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '1rem' }}>Total Sales Order</span>
              <span style={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--accent-primary)', fontFamily: 'monospace' }}>
                {formatRupiah(Number(so.total))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
