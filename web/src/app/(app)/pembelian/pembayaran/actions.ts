'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisHistori } from '@prisma/client';

export interface AlokasiBayarHutangItem {
  invoiceId: number;
  noInvoice: string;
  bayar: number;
  potongan: number;
}

export interface CreatePembayaranHutangInput {
  tglBukti: string;
  kodeSupplier: string;
  metodeBayar: string;
  noGiro?: string;
  noRef?: string;
  keterangan?: string;
  items: AlokasiBayarHutangItem[];
}

export async function createPembayaranHutangAction(input: CreatePembayaranHutangInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodeSupplier) {
    return { success: false, error: 'Supplier wajib dipilih.' };
  }
  const validItems = (input.items || []).filter((it) => it.bayar > 0 || it.potongan > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 invoice pembelian dengan nilai bayar > 0.' };
  }

  const totalBayar = validItems.reduce((acc, it) => acc + it.bayar, 0);
  const tglBukti = new Date(input.tglBukti);
  const noBukti = await generateNoBukti('BYRH', tglBukti);

  const bayar = await db.$transaction(async (tx) => {
    const created = await tx.pembayaranHutang.create({
      data: {
        noBukti,
        tglBukti,
        kodeSupplier: input.kodeSupplier,
        metodeBayar: input.metodeBayar,
        noGiro: input.noGiro || null,
        noRef: input.noRef || null,
        jumlahBayar: totalBayar,
        keterangan: input.keterangan || null,
        createdBy: user.username,
        details: {
          create: validItems.map((it) => ({
            invoiceId: it.invoiceId,
            nilaiBayar: it.bayar,
            nilaiPotongan: it.potongan,
            keterangan: `Pelunasan ${it.noInvoice}`,
          })),
        },
      },
    });

    for (const it of validItems) {
      const inv = await tx.invoiceBeli.findUnique({ where: { id: it.invoiceId } });
      if (inv) {
        const akumBayarBaru = Number(inv.akumBayar) + it.bayar;
        const akumPotonganBaru = Number(inv.akumPotongan) + it.potongan;
        const totalTertutup =
          akumBayarBaru + akumPotonganBaru + Number(inv.akumRetur) + Number(inv.akumNotaDebet);
        await tx.invoiceBeli.update({
          where: { id: it.invoiceId },
          data: {
            akumBayar: akumBayarBaru,
            akumPotongan: akumPotonganBaru,
            isPaid: totalTertutup >= Number(inv.total),
          },
        });
      }

      // Debet pada histori_hutang mengurangi saldo hutang
      await tx.historiHutang.create({
        data: {
          kodeSupplier: input.kodeSupplier,
          tgl: tglBukti,
          jenis: JenisHistori.pembayaran,
          noBukti,
          invoiceId: it.invoiceId,
          debet: it.bayar + it.potongan,
          kredit: 0,
          keterangan: `Pembayaran Hutang ${it.noInvoice} via ${input.metodeBayar}`,
        },
      });
    }

    return created;
  });

  revalidatePath('/pembelian/pembayaran');
  revalidatePath('/pembelian/invoice-beli');
  revalidatePath('/pembelian/kartu');
  return { success: true, id: bayar.id, noBukti: bayar.noBukti };
}

