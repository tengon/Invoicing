import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate, formatNumber } from '@/lib/format';
import { terbilangRupiah } from '@/lib/terbilang';
import {
  ArrowLeft,
  Printer,
  FileCheck2,
  CreditCard,
  Building,
  Calendar,
} from 'lucide-react';

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invoiceId = Number(id);
  if (isNaN(invoiceId)) notFound();

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      pelanggan: true,
      details: {
        include: { item: true },
        orderBy: { noUrut: 'asc' },
      },
      fakturPajak: true,
      kwitansi: true,
      pembayaran: {
        include: { bayar: true },
      },
    },
  });

  if (!invoice) notFound();

  const sisaPiutang = Number(invoice.total) - Number(invoice.akumBayar);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/invoice" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Daftar Invoice</span>
          </Link>
          <div>
            <h1 className="page-title">Invoice {invoice.noInvoice}</h1>
            <p className="page-desc">
              Diterbitkan {formatDate(invoice.tglInvoice)} • Jatuh Tempo {formatDate(invoice.tglJatuhTempo)}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link
            href={`/print/invoice/${invoice.id}`}
            target="_blank"
            className="btn btn-secondary"
          >
            <Printer size={16} />
            <span>Cetak Invoice</span>
          </Link>
          <Link
            href={`/piutang/pembayaran/baru?invoiceId=${invoice.id}`}
            className="btn btn-primary"
          >
            <CreditCard size={16} />
            <span>Input Pembayaran</span>
          </Link>
        </div>
      </div>

      {/* Status Banners */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Status Pembayaran</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.2rem' }}>
              {invoice.isPaid ? (
                <span style={{ color: 'var(--accent-success)' }}>Lunas</span>
              ) : Number(invoice.akumBayar) > 0 ? (
                <span style={{ color: 'var(--accent-info)' }}>Dibayar Sebagian</span>
              ) : (
                <span style={{ color: 'var(--accent-warning)' }}>Belum Dibayar</span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sisa Tagihan</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
              {formatRupiah(sisaPiutang)}
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Faktur Pajak Keluaran</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '0.2rem', fontFamily: 'var(--font-mono)' }}>
              {invoice.fakturPajak.length > 0 ? (
                invoice.fakturPajak[0].noFaktur
              ) : invoice.isPpn ? (
                <span style={{ color: 'var(--accent-warning)' }}>Belum Dibuat</span>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>Non-PPN</span>
              )}
            </div>
          </div>
          {invoice.isPpn && invoice.fakturPajak.length === 0 && (
            <Link href={`/penjualan/faktur-pajak/generate?invoiceId=${invoice.id}`} className="btn btn-secondary btn-sm">
              <FileCheck2 size={14} />
              <span>Buat FP</span>
            </Link>
          )}
        </div>
      </div>

      {/* Customer & Document Information */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Building size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Data Pelanggan (Tagihan Kepada)</h2>
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>{invoice.pelanggan.nama}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            {invoice.pelanggan.alamat || 'Alamat belum diisi'}
          </div>
          <div style={{ marginTop: '0.75rem', fontSize: '0.825rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>NPWP: </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{invoice.pelanggan.npwp || '-'}</span>
            </div>
            {invoice.pelanggan.nitku && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>NITKU: </span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{invoice.pelanggan.nitku}</span>
              </div>
            )}
            {invoice.noPoPelanggan && (
              <div>
                <span style={{ color: 'var(--text-muted)' }}>No. PO Pembeli: </span>
                <span style={{ fontWeight: 600 }}>{invoice.noPoPelanggan}</span>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Calendar size={18} style={{ color: 'var(--accent-info)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Ketentuan Penagihan</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem' }}>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Tanggal Invoice:</div>
              <div style={{ fontWeight: 600 }}>{formatDate(invoice.tglInvoice)}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Jatuh Tempo:</div>
              <div style={{ fontWeight: 600 }}>{formatDate(invoice.tglJatuhTempo)}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Term of Payment:</div>
              <div style={{ fontWeight: 600 }}>{invoice.kodeTop || 'COD / Tunai'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>Dibuat Oleh:</div>
              <div style={{ fontWeight: 600 }}>{invoice.createdBy || '-'}</div>
            </div>
          </div>
          {invoice.catatan && (
            <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)', fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
              <strong>Catatan:</strong> {invoice.catatan}
            </div>
          )}
        </div>
      </div>

      {/* Items Table */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>Rincian Tagihan</h2>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '5%', textAlign: 'center' }}>No</th>
                <th>Kode & Deskripsi Barang</th>
                <th style={{ width: '10%' }}>Satuan</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Qty</th>
                <th style={{ width: '16%', textAlign: 'right' }}>Harga Satuan</th>
                <th style={{ width: '12%', textAlign: 'right' }}>Diskon</th>
                <th style={{ width: '18%', textAlign: 'right' }}>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {invoice.details.map((d, i) => (
                <tr key={d.id}>
                  <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{i + 1}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{d.keterangan || d.item.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {d.kodeItem}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{d.satuan}</span>
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {formatNumber(Number(d.qty), 2)}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {formatRupiah(Number(d.hargaSatuan))}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {Number(d.diskon) > 0 ? formatRupiah(Number(d.diskon)) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {formatRupiah(Number(d.jumlah))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Footer */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '0.35rem' }}>
            Terbilang Nilai Total:
          </div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-primary)', fontWeight: 600 }}>
            &ldquo;{terbilangRupiah(Number(invoice.total))}&rdquo;
          </div>
        </div>

        <div className="card" style={{ background: 'var(--bg-secondary)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal:</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(Number(invoice.subtotal))}</span>
            </div>
            {Number(invoice.diskon) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Diskon Faktur:</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#f87171' }}>
                  -{formatRupiah(Number(invoice.diskon))}
                </span>
              </div>
            )}
            {Number(invoice.uangMuka) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Uang Muka (DP):</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>-{formatRupiah(Number(invoice.uangMuka))}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Dasar Pengenaan Pajak (DPP):</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(Number(invoice.dpp))}</span>
            </div>
            {invoice.isPpn && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>PPN ({Number(invoice.tarifPpn)}%):</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(Number(invoice.ppn))}</span>
              </div>
            )}
            {Number(invoice.ongkosKirim) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Ongkos Kirim:</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(Number(invoice.ongkosKirim))}</span>
              </div>
            )}
            {Number(invoice.materai) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Materai:</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(Number(invoice.materai))}</span>
              </div>
            )}
            <div style={{ height: '2px', background: 'var(--border)', margin: '0.4rem 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Total:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '1.35rem', color: 'var(--accent-primary)' }}>
                {formatRupiah(Number(invoice.total))}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
