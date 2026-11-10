'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisHistori } from '@prisma/client';

export interface AlokasiBayarItem {
  invoiceId: number;
  noInvoice: string;
  sisaPiutang: number;
  bayar: number;
  potongan: number;
}

export interface CreatePembayaranInput {
  tglBayar: string;
  kodePelanggan: string;
  caraBayar: string; // 'KAS' | 'BANK' | 'GIRO'
  noRekening?: string;
  noGiro?: string;
  tglGiro?: string;
  keterangan?: string;
  items: AlokasiBayarItem[];
}

export async function createPembayaranPiutangAction(input: CreatePembayaranInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }

  const validItems = input.items.filter((it) => it.bayar > 0 || it.potongan > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 invoice dengan nominal bayar > 0.' };
  }

  const totalBayar = validItems.reduce((acc, it) => acc + it.bayar, 0);
  const totalPotongan = validItems.reduce((acc, it) => acc + it.potongan, 0);
  const total = totalBayar + totalPotongan;

  const tglBayar = new Date(input.tglBayar);
  const tglGiro = input.tglGiro ? new Date(input.tglGiro) : null;
  const noBukti = await generateNoBukti('BYR', tglBayar);

  const bayar = await db.$transaction(async (tx) => {
    // Buat header pembayaran piutang
    const newBayar = await tx.pembayaranPiutang.create({
      data: {
        noBukti,
        tglBukti: tglBayar,
        kodePelanggan: input.kodePelanggan,
        metodeBayar: input.caraBayar,
        noGiro: input.noGiro,
        tglCair: tglGiro,
        jumlahBayar: totalBayar,
        keterangan: input.keterangan,
        createdBy: user.username,
        details: {
          create: validItems.map((it) => ({
            invoiceId: it.invoiceId,
            nilaiBayar: it.bayar,
            nilaiPotongan: it.potongan,
            keterangan: `Pembayaran ${it.noInvoice}`,
          })),
        },
      },
      include: { details: true },
    });

    // Update setiap invoice dan catat di histori_piutang
    for (const it of validItems) {
      const inv = await tx.invoice.findUnique({ where: { id: it.invoiceId } });
      if (inv) {
        const akumBayarBaru = Number(inv.akumBayar) + it.bayar;
        const akumPotonganBaru = Number(inv.akumPotongan) + it.potongan;
        const totalTertutup = akumBayarBaru + akumPotonganBaru + Number(inv.akumRetur) + Number(inv.akumNotaKredit);
        const isPaid = totalTertutup >= Number(inv.total);

        await tx.invoice.update({
          where: { id: it.invoiceId },
          data: {
            akumBayar: akumBayarBaru,
            akumPotongan: akumPotonganBaru,
            isPaid,
            ketBayar: isPaid ? 'LUNAS' : `Terbayar ${akumBayarBaru}`,
          },
        });
      }

      // Catat di histori_piutang (Kredit mengurangi piutang)
      await tx.historiPiutang.create({
        data: {
          kodePelanggan: input.kodePelanggan,
          tgl: tglBayar,
          jenis: JenisHistori.pembayaran,
          noBukti: noBukti,
          keterangan: `Pembayaran Invoice ${it.noInvoice} via ${input.caraBayar}`,
          debet: 0,
          kredit: it.bayar + it.potongan,
          invoiceId: it.invoiceId,
        },
      });
    }

    return newBayar;
  });

  revalidatePath('/piutang/pembayaran');
  revalidatePath('/piutang/kartu');
  revalidatePath('/penjualan/invoice');

  return { success: true, id: bayar.id, noBukti: bayar.noBukti };
}
