'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisMutasi } from '@prisma/client';

export interface CreateBtbItemInput {
  kodeItem: string;
  keterangan?: string;
  qty: number;
  hargaSatuan: number;
  poDetailId?: number;
}

export interface CreateBtbInput {
  tglBtb: string;
  kodeGudang: string;
  kodeSupplier: string;
  poId?: number;
  noSjSupplier?: string;
  keterangan?: string;
  items: CreateBtbItemInput[];
}

export async function createBtbAction(input: CreateBtbInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodeSupplier) {
    return { success: false, error: 'Supplier wajib dipilih.' };
  }
  if (!input.kodeGudang) {
    return { success: false, error: 'Gudang penerima wajib dipilih.' };
  }
  const validItems = (input.items || []).filter((it) => it.kodeItem && it.qty > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 item barang dengan qty > 0.' };
  }

  const tglBtb = new Date(input.tglBtb);
  const nilai = validItems.reduce((acc, it) => acc + it.qty * it.hargaSatuan, 0);
  const noBtb = await generateNoBukti('BTB', tglBtb);

  const btb = await db.$transaction(async (tx) => {
    const created = await tx.btb.create({
      data: {
        noBtb,
        tglBtb,
        kodeGudang: input.kodeGudang,
        kodeSupplier: input.kodeSupplier,
        poId: input.poId || null,
        noSjSupplier: input.noSjSupplier || null,
        keterangan: input.keterangan || null,
        nilai,
        createdBy: user.username,
        details: {
          create: validItems.map((it, idx) => ({
            noUrut: idx + 1,
            kodeItem: it.kodeItem,
            keterangan: it.keterangan || null,
            qty: it.qty,
            hargaSatuan: it.hargaSatuan,
            jumlah: it.qty * it.hargaSatuan,
            poDetailId: it.poDetailId || null,
          })),
        },
      },
      include: { details: true },
    });

    for (const d of created.details) {
      await tx.kartuItem.create({
        data: {
          kodeItem: d.kodeItem,
          kodeGudang: input.kodeGudang,
          tgl: tglBtb,
          jenis: JenisMutasi.btb,
          refId: created.id,
          noBukti: noBtb,
          keterangan: `Penerimaan Barang ${noBtb} dari ${input.kodeSupplier}`,
          qtyMasuk: d.qty,
          qtyKeluar: 0,
          hpp: d.hargaSatuan,
          nilaiMasuk: d.jumlah,
          nilaiKeluar: 0,
        },
      });

      await tx.stokItem.upsert({
        where: {
          kodeItem_kodeGudang: {
            kodeItem: d.kodeItem,
            kodeGudang: input.kodeGudang,
          },
        },
        update: {
          qty: { increment: d.qty },
          nilai: { increment: d.jumlah },
        },
        create: {
          kodeItem: d.kodeItem,
          kodeGudang: input.kodeGudang,
          qty: d.qty,
          nilai: d.jumlah,
          hppRata: d.hargaSatuan,
        },
      });
    }

    return created;
  });

  revalidatePath('/pembelian/btb');
  revalidatePath('/pembelian/po');
  revalidatePath('/inventori');
  return { success: true, id: btb.id, noBtb: btb.noBtb };
}

