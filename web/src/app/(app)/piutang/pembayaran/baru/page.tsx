import Link from 'next/link';
import { db } from '@/lib/db';
import { PembayaranCreateForm } from './PembayaranCreateForm';
import { ArrowLeft } from 'lucide-react';

export default async function BaruPembayaranPage() {
  const [customers, unpaidInvoices, pref] = await Promise.all([
    db.pelanggan.findMany({
      where: { aktif: true },
      select: {
        kode: true,
        nama: true,
      },
      orderBy: { kode: 'asc' },
    }),
    db.invoice.findMany({
      where: { isPaid: false },
      select: {
        id: true,
        noInvoice: true,
        tglInvoice: true,
        tglJatuhTempo: true,
        kodePelanggan: true,
        total: true,
        akumBayar: true,
        akumPotongan: true,
      },
      orderBy: { tglInvoice: 'asc' },
    }),
    db.preferensi.findFirst(),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/piutang/pembayaran" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Input Pembayaran Piutang</h1>
            <p className="page-desc">Alokasikan pelunasan pembayaran ke invoice pelanggan yang belum lunas</p>
          </div>
        </div>
      </div>

      <PembayaranCreateForm
        customers={customers}
        invoices={unpaidInvoices.map((inv) => ({
          id: inv.id,
          noInvoice: inv.noInvoice,
          tglInvoice: inv.tglInvoice.toISOString(),
          tglJatuhTempo: inv.tglJatuhTempo.toISOString(),
          kodePelanggan: inv.kodePelanggan,
          total: Number(inv.total),
          terbayar: Number(inv.akumBayar) + Number(inv.akumPotongan),
          sisaPiutang: Math.max(0, Number(inv.total) - (Number(inv.akumBayar) + Number(inv.akumPotongan))),
        }))}
        defaultRekening=""
      />
    </div>
  );
}
