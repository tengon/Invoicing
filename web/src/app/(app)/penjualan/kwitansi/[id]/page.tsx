import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import {
  ArrowLeft,
  Printer,
  Receipt,
} from 'lucide-react';

export default async function KwitansiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const kwtId = Number(id);
  if (isNaN(kwtId)) notFound();

  const kwt = await db.kwitansi.findUnique({
    where: { id: kwtId },
    include: {
      pelanggan: true,
      invoice: true,
    },
  });

  if (!kwt) notFound();

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/kwitansi" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">{kwt.noKwitansi}</h1>
            <p className="page-desc">
              Kwitansi pembayaran tertanggal {formatDate(kwt.tglKwitansi)} dari {kwt.pelanggan.nama}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link
            href={`/print/kwitansi/${kwt.id}`}
            target="_blank"
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Printer size={16} />
            <span>Cetak Kwitansi</span>
          </Link>
        </div>
      </div>

      {/* Kwitansi Card Preview */}
      <div className="card" style={{ maxWidth: '800px', margin: '0 auto 2rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Receipt size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Tanda Terima Pembayaran</h2>
          </div>
          <span className="badge badge-success">Terbit</span>
        </div>
        <div className="card-body" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>No. Kwitansi:</span>
              <span style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '1.1rem', color: 'var(--accent-primary)' }}>
                {kwt.noKwitansi}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Telah Diterima Dari:</span>
              <div>
                <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>{kwt.pelanggan.nama}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginLeft: '0.5rem' }}>
                  ({kwt.pelanggan.kode})
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Uang Sejumlah:</span>
              <div
                style={{
                  background: 'rgba(59, 130, 246, 0.08)',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  fontStyle: 'italic',
                  fontWeight: 600,
                  fontSize: '1rem',
                  color: 'var(--text-primary)',
                }}
              >
                # {kwt.terbilang} #
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Untuk Pembayaran:</span>
              <div style={{ color: 'var(--text-primary)', lineHeight: 1.5 }}>
                {kwt.untukPembayaran}
              </div>
            </div>

            {kwt.invoice && (
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '0.5rem', alignItems: 'baseline' }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Rujukan Invoice:</span>
                <Link
                  href={`/penjualan/invoice/${kwt.invoice.id}`}
                  style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
                >
                  {kwt.invoice.noInvoice}
                </Link>
              </div>
            )}

            <div
              style={{
                borderTop: '2px dashed var(--border)',
                paddingTop: '1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Jumlah Nominal:</span>
                <div style={{ fontSize: '1.5rem', fontWeight: 900, fontFamily: 'monospace', color: 'var(--accent-primary)' }}>
                  {formatRupiah(Number(kwt.nilai))}
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Tanggal Pembayaran:</div>
                <div style={{ fontWeight: 600 }}>{formatDate(kwt.tglKwitansi)}</div>
              </div>
            </div>

            {kwt.footer && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <strong>Catatan:</strong> {kwt.footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
