import Link from 'next/link';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import { ReturJualCreateForm } from './ReturJualCreateForm';

export default async function BaruReturPenjualanPage() {
  const [customers, gudangs, invoices, items, pref] = await Promise.all([
    db.pelanggan.findMany({ where: { aktif: true }, select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.gudang.findMany({ select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.invoice.findMany({ select: { id: true, noInvoice: true, kodePelanggan: true }, orderBy: { tglInvoice: 'desc' } }),
    db.item.findMany({ where: { aktif: true }, select: { kode: true, nama: true, satuan: true, hargaJual1: true }, orderBy: { kode: 'asc' } }),
    db.preferensi.findFirst(),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/retur" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Retur Penjualan Baru</h1>
            <p className="page-desc">Catat pengembalian barang dari pelanggan ke gudang</p>
          </div>
        </div>
      </div>

      <ReturJualCreateForm
        customers={customers}
        gudangs={gudangs}
        invoices={invoices}
        items={items.map((it) => ({ ...it, hargaJual1: Number(it.hargaJual1) }))}
        defaultTarifPpn={Number(pref?.tarifPpn || 12)}
      />
    </div>
  );
}

