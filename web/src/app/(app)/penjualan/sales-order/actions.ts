'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { hitungTotalDokumen, ItemRowCalculation } from '@/lib/calculations';

export interface CreateSoItemInput {
  kodeItem: string;
  keterangan?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
  diskonPersen?: number;
  tglKirim?: string;
}

export interface CreateSoInput {
  tglSo: string;
  kodePelanggan: string;
  alamatKirim?: string;
  noPoPelanggan?: string;
  tglPo?: string;
  kodeTop?: string;
  tglKirim?: string;
  namaPemesan?: string;
  caraKirim?: string;
  kodeMataUang?: string;
  isPpn: boolean;
  isIncPpn: boolean;
  tarifPpn: number;
  diskonHeader: number;
  uangMuka: number;
  ongkosKirim: number;
  keterangan?: string;
  items: CreateSoItemInput[];
}

export async function createSalesOrderAction(input: CreateSoInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }
  if (!input.items || input.items.length === 0) {
    return { success: false, error: 'Daftar item pesanan tidak boleh kosong.' };
  }

  const tglSo = new Date(input.tglSo);
  const tglPo = input.tglPo ? new Date(input.tglPo) : null;
  const tglKirim = input.tglKirim ? new Date(input.tglKirim) : null;

  // Kalkulasi total
  const calcItems: ItemRowCalculation[] = input.items.map((it) => ({
    qty: it.qty,
    hargaSatuan: it.hargaSatuan,
    diskonPersen: it.diskonPersen,
  }));

  const totals = hitungTotalDokumen({
    items: calcItems,
    diskonHeader: input.diskonHeader,
    uangMuka: input.uangMuka,
    ongkosKirim: input.ongkosKirim,
    materai: 0,
    tarifPpn: input.tarifPpn,
    isPpn: input.isPpn,
    isIncPpn: input.isIncPpn,
    pakaiDppNilaiLain: false,
  });

  const noSo = await generateNoBukti('SO', tglSo);

  const so = await db.salesOrder.create({
    data: {
      noSo,
      tglSo,
      kodePelanggan: input.kodePelanggan,
      alamatKirim: input.alamatKirim,
      noPoPelanggan: input.noPoPelanggan,
      tglPo,
      kodeTop: input.kodeTop,
      tglKirim,
      namaPemesan: input.namaPemesan,
      caraKirim: input.caraKirim,
      kodeMataUang: input.kodeMataUang || 'IDR',
      isPpn: input.isPpn,
      isIncPpn: input.isIncPpn,
      tarifPpn: input.tarifPpn,
      subtotal: totals.subtotal,
      diskonPersen: 0,
      diskon: totals.diskonHeader + totals.diskonDetailTotal,
      uangMuka: input.uangMuka,
      dpp: totals.dpp,
      ppn: totals.ppn,
      ongkosKirim: input.ongkosKirim,
      total: totals.total,
      keterangan: input.keterangan,
      isClosed: false,
      createdBy: user.username,
      details: {
        create: input.items.map((it, idx) => {
          const rowGross = it.qty * it.hargaSatuan;
          const rowDisc = it.diskonPersen ? (rowGross * it.diskonPersen) / 100 : 0;
          return {
            noUrut: idx + 1,
            kodeItem: it.kodeItem,
            keterangan: it.keterangan || null,
            satuan: it.satuan || 'PCS',
            qty: it.qty,
            qtyTerkirim: 0,
            hargaSatuan: it.hargaSatuan,
            diskonPersen: it.diskonPersen || 0,
            diskon: rowDisc,
            jumlah: rowGross - rowDisc,
            tglKirim: it.tglKirim ? new Date(it.tglKirim) : null,
          };
        }),
      },
    },
  });

  revalidatePath('/penjualan/sales-order');
  return { success: true, id: so.id, noSo: so.noSo };
}

export async function toggleCloseSalesOrderAction(id: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  const so = await db.salesOrder.findUnique({ where: { id } });
  if (!so) return { success: false, error: 'Sales Order tidak ditemukan' };

  await db.salesOrder.update({
    where: { id },
    data: {
      isClosed: !so.isClosed,
      updatedBy: user.username,
    },
  });

  revalidatePath('/penjualan/sales-order');
  revalidatePath(`/penjualan/sales-order/${id}`);
  return { success: true, isClosed: !so.isClosed };
}
