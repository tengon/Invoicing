'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { hitungTotalDokumen, ItemRowCalculation } from '@/lib/calculations';
import { JenisHistori } from '@prisma/client';

export interface CreateInvoiceItemInput {
  kodeItem: string;
  keterangan?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
  diskonPersen?: number;
}

export interface CreateInvoiceInput {
  tglInvoice: string;
  kodePelanggan: string;
  noPoPelanggan?: string;
  kodeTop?: string;
  isPpn: boolean;
  isIncPpn: boolean;
  pakaiDppNilaiLain: boolean;
  tarifPpn: number;
  diskonHeader: number;
  uangMuka: number;
  ongkosKirim: number;
  materai: number;
  catatan?: string;
  items: CreateInvoiceItemInput[];
}

export async function createInvoiceAction(input: CreateInvoiceInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }
  if (!input.items || input.items.length === 0) {
    return { success: false, error: 'Daftar item invoice tidak boleh kosong.' };
  }

  const tglInvoice = new Date(input.tglInvoice);

  // Ambil TOP pelanggan untuk hitung jatuh tempo
  const tglJatuhTempo = new Date(tglInvoice);
  if (input.kodeTop) {
    const top = await db.top.findUnique({ where: { kode: input.kodeTop } });
    if (top && top.jumlahHari > 0) {
      tglJatuhTempo.setDate(tglJatuhTempo.getDate() + top.jumlahHari);
    }
  }

  // Hitung total dengan kalkulator standar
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
    materai: input.materai,
    tarifPpn: input.tarifPpn,
    isPpn: input.isPpn,
    isIncPpn: input.isIncPpn,
    pakaiDppNilaiLain: input.pakaiDppNilaiLain,
  });

  // Nomor Invoice otomatis
  const noInvoice = await generateNoBukti('INV', tglInvoice);

  // Simpan dalam transaksi database
  const invoice = await db.$transaction(async (tx) => {
    const inv = await tx.invoice.create({
      data: {
        noInvoice,
        tglInvoice,
        kodePelanggan: input.kodePelanggan,
        noPoPelanggan: input.noPoPelanggan || null,
        kodeTop: input.kodeTop || null,
        tglJatuhTempo,
        isPpn: input.isPpn,
        isIncPpn: input.isIncPpn,
        tarifPpn: input.isPpn ? input.tarifPpn : 0,
        subtotal: totals.subtotal,
        diskon: totals.diskonHeader,
        uangMuka: totals.uangMuka,
        dpp: totals.dpp,
        dppNilaiLain: totals.dppNilaiLain,
        ppn: totals.ppn,
        ongkosKirim: totals.ongkosKirim,
        materai: totals.materai,
        total: totals.total,
        catatan: input.catatan || null,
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
              hargaSatuan: it.hargaSatuan,
              diskonPersen: it.diskonPersen || 0,
              diskon: rowDisc,
              jumlah: rowGross - rowDisc,
            };
          }),
        },
      },
    });

    // Catat ke Buku Besar Piutang (HistoriPiutang - Debet menambah piutang)
    await tx.historiPiutang.create({
      data: {
        kodePelanggan: input.kodePelanggan,
        tgl: tglInvoice,
        jenis: JenisHistori.invoice,
        noBukti: noInvoice,
        invoiceId: inv.id,
        debet: totals.total,
        kredit: 0,
        keterangan: `Penjualan Invoice No. ${noInvoice}`,
      },
    });

    return inv;
  });

  revalidatePath('/penjualan/invoice');
  revalidatePath('/dashboard');
  revalidatePath('/piutang/kartu');

  return { success: true, invoiceId: invoice.id };
}
