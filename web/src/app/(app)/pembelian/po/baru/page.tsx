import Link from 'next/link';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import { PurchaseOrderCreateForm } from './PurchaseOrderCreateForm';

export default async function BaruPurchaseOrderPage() {
  const [suppliers, items, tops, pref] = await Promise.all([
    db.supplier.findMany({ where: { aktif: true }, select: { kode: true, nama: true, kodeTop: true }, orderBy: { kode: 'asc' } }),
    db.item.findMany({ where: { aktif: true }, select: { kode: true, nama: true, satuan: true, hargaJual1: true }, orderBy: { kode: 'asc' } }),
    db.top.findMany({ select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.preferensi.findFirst(),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/pembelian/po" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Purchase Order Baru</h1>
            <p className="page-desc">Catat pesanan pembelian barang/jasa ke supplier</p>
          </div>
        </div>
      </div>

      <PurchaseOrderCreateForm
        suppliers={suppliers}
        items={items.map((it) => ({ ...it, hargaJual1: Number(it.hargaJual1) }))}
        tops={tops}
        defaultTarifPpn={Number(pref?.tarifPpn || 12)}
      />
    </div>
  );
}

