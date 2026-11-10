import Link from 'next/link';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import { InvoiceBeliCreateForm } from './InvoiceBeliCreateForm';

export default async function BaruInvoiceBeliPage() {
  const [suppliers, items, tops, pref] = await Promise.all([
    db.supplier.findMany({ where: { aktif: true }, select: { kode: true, nama: true, kodeTop: true }, orderBy: { kode: 'asc' } }),
    db.item.findMany({ where: { aktif: true }, select: { kode: true, nama: true, satuan: true, hargaJual1: true }, orderBy: { kode: 'asc' } }),
    db.top.findMany({ select: { kode: true, nama: true, jumlahHari: true }, orderBy: { kode: 'asc' } }),
    db.preferensi.findFirst(),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/pembelian/invoice-beli" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Input Invoice Pembelian Baru</h1>
            <p className="page-desc">Catat tagihan pembelian dari supplier dan saldo hutang dagang</p>
          </div>
        </div>
      </div>

      <InvoiceBeliCreateForm
        suppliers={suppliers}
        items={items.map((it) => ({ ...it, hargaJual1: Number(it.hargaJual1) }))}
        tops={tops}
        defaultTarifPpn={Number(pref?.tarifPpn || 12)}
      />
    </div>
  );
}

