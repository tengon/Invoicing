'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisHistori, JenisMutasi } from '@prisma/client';

export interface CreateReturJualItemInput {
  kodeItem: string;
  keterangan?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
}

export interface CreateReturJualInput {
  tglRetur: string;
  kodePelanggan: string;
  invoiceId?: number;
  kodeGudang: string;
  noFakturPajak?: string;
  tarifPpn: number;
  keterangan?: string;
  items: CreateReturJualItemInput[];
}

export async function createReturJualAction(input: CreateReturJualInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }
  if (!input.kodeGudang) {
    return { success: false, error: 'Gudang penerima retur wajib dipilih.' };
  }
  const validItems = (input.items || []).filter((it) => it.kodeItem && it.qty > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 item retur dengan qty > 0.' };
  }

  const tglRetur = new Date(input.tglRetur);
  const subtotal = validItems.reduce((acc, it) => acc + it.qty * it.hargaSatuan, 0);
  const dpp = subtotal;
  const ppn = Math.round((dpp * (input.tarifPpn || 0)) / 100);
  const total = dpp + ppn;

  const noRetur = await generateNoBukti('RJ', tglRetur);

  const retur = await db.$transaction(async (tx) => {
    const created = await tx.returJual.create({
      data: {
        noRetur,
        tglRetur,
        kodePelanggan: input.kodePelanggan,
        invoiceId: input.invoiceId || null,
        kodeGudang: input.kodeGudang,
        noFakturPajak: input.noFakturPajak || null,
        tarifPpn: input.tarifPpn,
        subtotal,
        dpp,
        ppn,
        total,
        keterangan: input.keterangan || null,
        createdBy: user.username,
        details: {
          create: validItems.map((it, idx) => ({
            noUrut: idx + 1,
            kodeItem: it.kodeItem,
            keterangan: it.keterangan || null,
            satuan: it.satuan || 'PCS',
            qty: it.qty,
            hargaSatuan: it.hargaSatuan,
            jumlah: it.qty * it.hargaSatuan,
          })),
        },
      },
      include: { details: true },
    });

    // Tambah stok kembali ke gudang
    for (const d of created.details) {
      await tx.kartuItem.create({
        data: {
          kodeItem: d.kodeItem,
          kodeGudang: input.kodeGudang,
          tgl: tglRetur,
          jenis: JenisMutasi.retur_jual,
          refId: created.id,
          noBukti: noRetur,
          keterangan: `Retur Penjualan ${noRetur} dari ${input.kodePelanggan}`,
          qtyMasuk: d.qty,
          qtyKeluar: 0,
        },
      });

      await tx.stokItem.upsert({
        where: {
          kodeItem_kodeGudang: {
            kodeItem: d.kodeItem,
            kodeGudang: input.kodeGudang,
          },
        },
        update: { qty: { increment: d.qty } },
        create: {
          kodeItem: d.kodeItem,
          kodeGudang: input.kodeGudang,
          qty: d.qty,
        },
      });
    }

    // Update invoice & histori piutang
    if (input.invoiceId) {
      const inv = await tx.invoice.findUnique({ where: { id: input.invoiceId } });
      if (inv) {
        const akumReturBaru = Number(inv.akumRetur) + total;
        const totalTertutup =
          Number(inv.akumBayar) + Number(inv.akumPotongan) + akumReturBaru + Number(inv.akumNotaKredit);
        await tx.invoice.update({
          where: { id: input.invoiceId },
          data: {
            akumRetur: akumReturBaru,
            isPaid: totalTertutup >= Number(inv.total),
          },
        });
      }
    }

    await tx.historiPiutang.create({
      data: {
        kodePelanggan: input.kodePelanggan,
        tgl: tglRetur,
        jenis: JenisHistori.retur,
        noBukti: noRetur,
        invoiceId: input.invoiceId || null,
        debet: 0,
        kredit: total,
        keterangan: input.keterangan || `Retur Penjualan ${noRetur}`,
      },
    });

    return created;
  });

  revalidatePath('/penjualan/retur');
  revalidatePath('/piutang/kartu');
  revalidatePath('/inventori');
  return { success: true, id: retur.id, noRetur: retur.noRetur };
}

