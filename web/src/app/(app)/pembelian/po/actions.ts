'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';

export interface CreatePoItemInput {
  kodeItem: string;
  keterangan?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
  diskonPersen?: number;
}

export interface CreatePoInput {
  tglPo: string;
  kodeSupplier: string;
  kodeTop?: string;
  noPenawaran?: string;
  tglKirim?: string;
  alamatKirim?: string;
  isPpn: boolean;
  tarifPpn: number;
  keterangan?: string;
  items: CreatePoItemInput[];
}

export async function createPurchaseOrderAction(input: CreatePoInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodeSupplier) {
    return { success: false, error: 'Supplier wajib dipilih.' };
  }
  const validItems = (input.items || []).filter((it) => it.kodeItem && it.qty > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 item pesanan dengan qty > 0.' };
  }

  const tglPo = new Date(input.tglPo);
  const tglKirim = input.tglKirim ? new Date(input.tglKirim) : null;

  let subtotal = 0;
  let diskonTotal = 0;
  const detailRows = validItems.map((it, idx) => {
    const gross = it.qty * it.hargaSatuan;
    const disc = it.diskonPersen ? (gross * it.diskonPersen) / 100 : 0;
    const net = gross - disc;
    subtotal += gross;
    diskonTotal += disc;
    return {
      noUrut: idx + 1,
      kodeItem: it.kodeItem,
      keterangan: it.keterangan || null,
      satuan: it.satuan || 'PCS',
      qty: it.qty,
      qtyDiterima: 0,
      hargaSatuan: it.hargaSatuan,
      diskonPersen: it.diskonPersen || 0,
      diskon: disc,
      jumlah: net,
    };
  });

  const dpp = subtotal - diskonTotal;
  const ppn = input.isPpn ? Math.round((dpp * (input.tarifPpn || 0)) / 100) : 0;
  const total = dpp + ppn;

  const noPo = await generateNoBukti('PO', tglPo);

  const po = await db.purchaseOrder.create({
    data: {
      noPo,
      tglPo,
      kodeSupplier: input.kodeSupplier,
      kodeTop: input.kodeTop || null,
      noPenawaran: input.noPenawaran || null,
      tglKirim,
      alamatKirim: input.alamatKirim || null,
      isPpn: input.isPpn,
      tarifPpn: input.tarifPpn,
      subtotal,
      diskon: diskonTotal,
      dpp,
      ppn,
      total,
      keterangan: input.keterangan || null,
      createdBy: user.username,
      details: {
        create: detailRows,
      },
    },
  });

  revalidatePath('/pembelian/po');
  return { success: true, id: po.id, noPo: po.noPo };
}

