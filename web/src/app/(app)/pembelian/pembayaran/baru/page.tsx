import Link from 'next/link';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import { PembayaranHutangCreateForm } from './PembayaranHutangCreateForm';

export default async function BaruPembayaranHutangPage() {
  const [suppliers, invoices] = await Promise.all([
    db.supplier.findMany({ where: { aktif: true }, select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.invoiceBeli.findMany({ where: { isPaid: false }, orderBy: { tglInvoice: 'asc' } }),
  ]);

  const mappedInvoices = invoices.map((inv) => ({
    id: inv.id,
    noInvoice: inv.noInvoice,
    noInvoiceSupplier: inv.noInvoiceSupplier,
    kodeSupplier: inv.kodeSupplier,
    sisaHutang:
      Number(inv.total) -
      Number(inv.akumBayar) -
      Number(inv.akumPotongan) -
      Number(inv.akumRetur) -
      Number(inv.akumNotaDebet),
  }));

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/pembelian/pembayaran" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Input Pembayaran Hutang Supplier</h1>
            <p className="page-desc">Alokasikan pembayaran kas/bank pada invoice pembelian supplier</p>
          </div>
        </div>
      </div>

      <PembayaranHutangCreateForm suppliers={suppliers} invoices={mappedInvoices} />
    </div>
  );
}

