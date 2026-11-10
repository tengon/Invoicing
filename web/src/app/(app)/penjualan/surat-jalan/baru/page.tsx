import Link from 'next/link';
import { db } from '@/lib/db';
import { SuratJalanCreateForm } from './SuratJalanCreateForm';
import { ArrowLeft } from 'lucide-react';

export default async function BaruSuratJalanPage({
  searchParams,
}: {
  searchParams: Promise<{ soId?: string }>;
}) {
  const { soId } = await searchParams;

  const [customers, items, warehouses, openSoList, preselectedSo] = await Promise.all([
    db.pelanggan.findMany({
      where: { aktif: true },
      select: {
        kode: true,
        nama: true,
        alamat: true,
        alamatKirim: { select: { id: true, label: true, alamat: true } },
      },
      orderBy: { kode: 'asc' },
    }),
    db.item.findMany({
      where: { aktif: true },
      select: { kode: true, nama: true, satuan: true },
      orderBy: { kode: 'asc' },
    }),
    db.gudang.findMany({
      select: { kode: true, nama: true },
      orderBy: { kode: 'asc' },
    }),
    db.salesOrder.findMany({
      where: { isClosed: false },
      select: { id: true, noSo: true, kodePelanggan: true },
      orderBy: { tglSo: 'desc' },
      take: 50,
    }),
    soId
      ? db.salesOrder.findUnique({
          where: { id: Number(soId) },
          include: {
            details: {
              include: { item: true },
              orderBy: { noUrut: 'asc' },
            },
          },
        })
      : null,
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/surat-jalan" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Surat Jalan Pengiriman</h1>
            <p className="page-desc">Terbitkan bukti serah terima barang ke kurir/ekspedisi dan pelanggan</p>
          </div>
        </div>
      </div>

      <SuratJalanCreateForm
        customers={customers}
        items={items}
        warehouses={warehouses}
        openSoList={openSoList}
        preselectedSo={
          preselectedSo
            ? {
                id: preselectedSo.id,
                noSo: preselectedSo.noSo,
                kodePelanggan: preselectedSo.kodePelanggan,
                noPoPelanggan: preselectedSo.noPoPelanggan || '',
                alamatKirim: preselectedSo.alamatKirim || '',
                caraKirim: preselectedSo.caraKirim || '',
                details: preselectedSo.details.map((d) => ({
                  soDetailId: d.id,
                  kodeItem: d.kodeItem,
                  namaItem: d.item.nama,
                  satuan: d.satuan || d.item.satuan,
                  qtySisa: Math.max(0, Number(d.qty) - Number(d.qtyTerkirim)),
                })),
              }
            : null
        }
      />
    </div>
  );
}
