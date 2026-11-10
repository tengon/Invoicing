'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisHistori } from '@prisma/client';

export interface CreateNotaKreditInput {
  tglNk: string;
  kodePelanggan: string;
  invoiceId?: number;
  keterangan?: string;
  items: { keterangan: string; jumlah: number; noPerkiraan?: string }[];
}

export async function createNotaKreditAction(input: CreateNotaKreditInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }
  const validItems = (input.items || []).filter((it) => it.keterangan && it.jumlah > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 baris rincian Nota Kredit dengan jumlah > 0.' };
  }

  const tglNk = new Date(input.tglNk);
  const nilai = validItems.reduce((acc, it) => acc + it.jumlah, 0);
  const noNk = await generateNoBukti('NK', tglNk);

  const nk = await db.$transaction(async (tx) => {
    const created = await tx.notaKredit.create({
      data: {
        noNk,
        tglNk,
        kodePelanggan: input.kodePelanggan,
        invoiceId: input.invoiceId || null,
        nilai,
        keterangan: input.keterangan || null,
        createdBy: user.username,
        details: {
          create: validItems.map((it, idx) => ({
            noUrut: idx + 1,
            keterangan: it.keterangan,
            jumlah: it.jumlah,
            noPerkiraan: it.noPerkiraan || null,
          })),
        },
      },
    });

    if (input.invoiceId) {
      const inv = await tx.invoice.findUnique({ where: { id: input.invoiceId } });
      if (inv) {
        const akumNkBaru = Number(inv.akumNotaKredit) + nilai;
        const totalTertutup =
          Number(inv.akumBayar) + Number(inv.akumPotongan) + Number(inv.akumRetur) + akumNkBaru;
        await tx.invoice.update({
          where: { id: input.invoiceId },
          data: {
            akumNotaKredit: akumNkBaru,
            isPaid: totalTertutup >= Number(inv.total),
          },
        });
      }
    }

    await tx.historiPiutang.create({
      data: {
        kodePelanggan: input.kodePelanggan,
        tgl: tglNk,
        jenis: JenisHistori.nota_kredit,
        noBukti: noNk,
        invoiceId: input.invoiceId || null,
        debet: 0,
        kredit: nilai,
        keterangan: input.keterangan || `Nota Kredit ${noNk}`,
      },
    });

    return created;
  });

  revalidatePath('/penjualan/nota-kredit');
  revalidatePath('/piutang/kartu');
  revalidatePath('/penjualan/invoice');
  return { success: true, id: nk.id, noNk: nk.noNk };
}

