import Link from 'next/link';
import { db } from '@/lib/db';
import { KwitansiCreateForm } from './KwitansiCreateForm';
import { ArrowLeft } from 'lucide-react';

export default async function BaruKwitansiPage({
  searchParams,
}: {
  searchParams: Promise<{ invoiceId?: string }>;
}) {
  const { invoiceId } = await searchParams;

  const [customers, pref, preselectedInvoice] = await Promise.all([
    db.pelanggan.findMany({
      where: { aktif: true },
      select: {
        kode: true,
        nama: true,
      },
      orderBy: { kode: 'asc' },
    }),
    db.preferensi.findFirst(),
    invoiceId
      ? db.invoice.findUnique({
          where: { id: Number(invoiceId) },
          select: {
            id: true,
            noInvoice: true,
            kodePelanggan: true,
            total: true,
            akumBayar: true,
          },
        })
      : null,
  ]);

  const defaultFooter =
    pref?.footerKwitansiPpn ||
    'Pembayaran dianggap sah bila bilyet giro/cek telah kliring di rekening kami: Bank BCA Cab. Sudirman No Rekening: 039-0123456 a.n. PT Krishand Indonesia';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/kwitansi" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Kwitansi Pembayaran</h1>
            <p className="page-desc">Terbitkan tanda bukti terima uang / pembayaran dari pelanggan</p>
          </div>
        </div>
      </div>

      <KwitansiCreateForm
        customers={customers}
        defaultFooter={defaultFooter}
        preselectedInvoice={
          preselectedInvoice
            ? {
                id: preselectedInvoice.id,
                noInvoice: preselectedInvoice.noInvoice,
                kodePelanggan: preselectedInvoice.kodePelanggan,
                sisaTagihan: Math.max(0, Number(preselectedInvoice.total) - Number(preselectedInvoice.akumBayar)),
              }
            : null
        }
      />
    </div>
  );
}
