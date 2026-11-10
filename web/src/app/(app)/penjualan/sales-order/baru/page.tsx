import Link from 'next/link';
import { db } from '@/lib/db';
import { SalesOrderCreateForm } from './SalesOrderCreateForm';
import { ArrowLeft } from 'lucide-react';

export default async function BaruSalesOrderPage() {
  const [customers, items, tops, pref] = await Promise.all([
    db.pelanggan.findMany({
      where: { aktif: true },
      select: {
        kode: true,
        nama: true,
        alamat: true,
        kodeTop: true,
        alamatKirim: { select: { id: true, label: true, alamat: true } },
      },
      orderBy: { kode: 'asc' },
    }),
    db.item.findMany({
      where: { aktif: true },
      select: { kode: true, nama: true, satuan: true, hargaJual1: true },
      orderBy: { kode: 'asc' },
    }),
    db.top.findMany({
      select: { kode: true, nama: true, jumlahHari: true },
      orderBy: { kode: 'asc' },
    }),
    db.preferensi.findFirst(),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/sales-order" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Sales Order Baru</h1>
            <p className="page-desc">Catat pesanan penjualan dari pelanggan dan jadwal rencana pengiriman</p>
          </div>
        </div>
      </div>

      <SalesOrderCreateForm
        customers={customers}
        items={items.map((i) => ({
          kode: i.kode,
          nama: i.nama,
          satuan: i.satuan,
          hargaJual1: Number(i.hargaJual1),
        }))}
        tops={tops}
        defaultTarifPpn={Number(pref?.tarifPpn || 12)}
      />
    </div>
  );
}
