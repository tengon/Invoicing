import Link from 'next/link';
import { db } from '@/lib/db';
import { InvoiceCreateForm } from './InvoiceCreateForm';
import { ArrowLeft } from 'lucide-react';

export default async function BaruInvoicePage() {
  const [customers, items, tops, pref] = await Promise.all([
    db.pelanggan.findMany({
      where: { aktif: true },
      select: { kode: true, nama: true, kodeTop: true, kodeTransaksiFp: true },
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
          <Link href="/penjualan/invoice" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Invoice Penjualan</h1>
            <p className="page-desc">Terbitkan tagihan baru lengkap dengan kalkulasi pajak dan jatuh tempo</p>
          </div>
        </div>
      </div>

      <InvoiceCreateForm
        customers={customers}
        items={items.map((i) => ({
          kode: i.kode,
          nama: i.nama,
          satuan: i.satuan,
          hargaJual1: Number(i.hargaJual1),
        }))}
        tops={tops}
        defaultTarifPpn={Number(pref?.tarifPpn || 12)}
        defaultPakaiDppNilaiLain={Boolean(pref?.pakaiDppNilaiLain ?? true)}
      />
    </div>
  );
}
