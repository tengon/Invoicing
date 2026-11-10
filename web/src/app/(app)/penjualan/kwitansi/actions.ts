'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { terbilangRupiah } from '@/lib/terbilang';

export interface CreateKwitansiInput {
  tglKwitansi: string;
  kodePelanggan: string;
  invoiceId?: number;
  nilai: number;
  untukPembayaran: string;
  footer?: string;
}

export async function createKwitansiAction(input: CreateKwitansiInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }
  if (!input.nilai || input.nilai <= 0) {
    return { success: false, error: 'Nilai kwitansi harus lebih besar dari 0.' };
  }

  const tglKwitansi = new Date(input.tglKwitansi);
  const noKwitansi = await generateNoBukti('KWT', tglKwitansi);
  const terbilangText = terbilangRupiah(input.nilai);

  const kwitansi = await db.kwitansi.create({
    data: {
      noKwitansi,
      tglKwitansi,
      kodePelanggan: input.kodePelanggan,
      invoiceId: input.invoiceId || null,
      nilai: input.nilai,
      terbilang: terbilangText,
      untukPembayaran: input.untukPembayaran,
      footer: input.footer,
      createdBy: user.username,
    },
  });

  revalidatePath('/penjualan/kwitansi');
  return { success: true, id: kwitansi.id, noKwitansi: kwitansi.noKwitansi };
}
