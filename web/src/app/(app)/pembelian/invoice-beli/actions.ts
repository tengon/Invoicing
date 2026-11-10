'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisHistori } from '@prisma/client';

export interface CreateInvoiceBeliItemInput {
  kodeItem: string;
  keterangan?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
  diskonPersen?: number;
}

export interface CreateInvoiceBeliInput {
  tglInvoice: string;
  tglJatuhTempo: string;
  kodeSupplier: string;
  kodeTop?: string;
  noInvoiceSupplier?: string;
  noFakturPajak?: string;
  isPpn: boolean;
  tarifPpn: number;
  keterangan?: string;
  items: CreateInvoiceBeliItemInput[];
}

export async function createInvoiceBeliAction(input: CreateInvoiceBeliInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodeSupplier) {
    return { success: false, error: 'Supplier wajib dipilih.' };
  }
  const validItems = (input.items || []).filter((it) => it.kodeItem && it.qty > 0);
  if (validItems.length === 0) {
    return { success: false, error: 'Minimal harus ada 1 item tagihan dengan qty > 0.' };
  }

  const tglInvoice = new Date(input.tglInvoice);
  const tglJatuhTempo = new Date(input.tglJatuhTempo || input.tglInvoice);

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
      hargaSatuan: it.hargaSatuan,
      diskonPersen: it.diskonPersen || 0,
      diskon: disc,
      jumlah: net,
    };
  });

  const dpp = subtotal - diskonTotal;
  const ppn = input.isPpn ? Math.round((dpp * (input.tarifPpn || 0)) / 100) : 0;
  const total = dpp + ppn;

  const noInvoice = await generateNoBukti('INVB', tglInvoice);

  const inv = await db.$transaction(async (tx) => {
    const created = await tx.invoiceBeli.create({
      data: {
        noInvoice,
        tglInvoice,
        tglJatuhTempo,
        kodeSupplier: input.kodeSupplier,
        kodeTop: input.kodeTop || null,
        noInvoiceSupplier: input.noInvoiceSupplier || null,
        noFakturPajak: input.noFakturPajak || null,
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

    // Catat hutang baru di histori_hutang (kredit = menambah hutang)
    await tx.historiHutang.create({
      data: {
        kodeSupplier: input.kodeSupplier,
        tgl: tglInvoice,
        jenis: JenisHistori.invoice,
        noBukti: noInvoice,
        invoiceId: created.id,
        debet: 0,
        kredit: total,
        keterangan: input.noInvoiceSupplier
          ? `Invoice Pembelian ${noInvoice} (Ref: ${input.noInvoiceSupplier})`
          : `Invoice Pembelian ${noInvoice}`,
      },
    });

    return created;
  });

  revalidatePath('/pembelian/invoice-beli');
  revalidatePath('/pembelian/kartu');
  return { success: true, id: inv.id, noInvoice: inv.noInvoice };
}

