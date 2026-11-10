import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import { ArrowLeft, Wallet, Building, FileText } from 'lucide-react';

export default async function PembayaranDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bayarId = Number(id);
  if (isNaN(bayarId)) notFound();

  const bayar = await db.pembayaranPiutang.findUnique({
    where: { id: bayarId },
    include: {
      pelanggan: true,
      details: {
        include: {
          invoice: true,
        },
        orderBy: { id: 'asc' },
      },
    },
  });

  if (!bayar) notFound();

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/piutang/pembayaran" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">{bayar.noBukti}</h1>
            <p className="page-desc">
              Penerimaan pembayaran tertanggal {formatDate(bayar.tglBukti)} dari {bayar.pelanggan.nama}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link
            href={`/piutang/kartu?pelanggan=${bayar.kodePelanggan}`}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <FileText size={16} />
            <span>Lihat Kartu Piutang</span>
          </Link>
        </div>
      </div>

      {/* Info Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Pelanggan</h2>
          </div>
          <div className="card-body">
            <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.25rem' }}>{bayar.pelanggan.nama}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Kode: {bayar.pelanggan.kode}</div>
            {bayar.pelanggan.alamat && (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {bayar.pelanggan.alamat}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Wallet size={16} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Metode & Rincian Pembayaran</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Metode Bayar</span>
              <span className="badge badge-info">{bayar.metodeBayar}</span>
            </div>
            {bayar.noRef && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>No. Referensi</span>
                <span style={{ fontFamily: 'monospace' }}>{bayar.noRef}</span>
              </div>
            )}
            {bayar.noGiro && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>No. Cek/Giro</span>
                <span style={{ fontWeight: 600 }}>{bayar.noGiro}</span>
              </div>
            )}
            {bayar.tglCair && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tgl Kliring Giro</span>
                <span>{formatDate(bayar.tglCair)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Diterima</span>
              <span style={{ fontWeight: 800, color: 'var(--success)', fontFamily: 'monospace' }}>
                {formatRupiah(Number(bayar.jumlahBayar))}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Details Table */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">Alokasi Pelunasan Tagihan</h2>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>#</th>
                <th>No. Invoice</th>
                <th>Tanggal Invoice</th>
                <th style={{ textAlign: 'right' }}>Total Faktur</th>
                <th style={{ textAlign: 'right' }}>Jumlah Dibayar</th>
                <th style={{ textAlign: 'right' }}>Potongan</th>
                <th style={{ textAlign: 'center' }}>Status Akhir</th>
              </tr>
            </thead>
            <tbody>
              {bayar.details.map((d, idx) => (
                <tr key={d.id}>
                  <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{idx + 1}</td>
                  <td>
                    <Link
                      href={`/penjualan/invoice/${d.invoice.id}`}
                      style={{ fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'monospace' }}
                    >
                      {d.invoice.noInvoice}
                    </Link>
                  </td>
                  <td>{formatDate(d.invoice.tglInvoice)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    {formatRupiah(Number(d.invoice.total))}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--success)' }}>
                    {formatRupiah(Number(d.nilaiBayar))}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    {Number(d.nilaiPotongan) > 0 ? formatRupiah(Number(d.nilaiPotongan)) : '-'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {d.invoice.isPaid ? (
                      <span className="badge badge-success">Lunas</span>
                    ) : (
                      <span className="badge badge-warning">Sebagian</span>
                    )}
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
