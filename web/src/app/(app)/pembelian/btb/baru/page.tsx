import Link from 'next/link';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import { BtbCreateForm } from './BtbCreateForm';

export default async function BaruBtbPage() {
  const [suppliers, gudangs, pos, items] = await Promise.all([
    db.supplier.findMany({ where: { aktif: true }, select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.gudang.findMany({ select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.purchaseOrder.findMany({ where: { isClosed: false }, select: { id: true, noPo: true, kodeSupplier: true }, orderBy: { tglPo: 'desc' } }),
    db.item.findMany({ where: { aktif: true }, select: { kode: true, nama: true, satuan: true, hargaJual1: true }, orderBy: { kode: 'asc' } }),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/pembelian/btb" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Bukti Terima Barang (BTB) Baru</h1>
            <p className="page-desc">Catat barang masuk dari supplier ke gudang</p>
          </div>
        </div>
      </div>

      <BtbCreateForm
        suppliers={suppliers}
        gudangs={gudangs}
        pos={pos}
        items={items.map((it) => ({ ...it, hargaJual1: Number(it.hargaJual1) }))}
      />
    </div>
  );
}

