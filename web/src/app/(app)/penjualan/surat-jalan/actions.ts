'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { generateNoBukti } from '@/lib/numbering';
import { JenisMutasi } from '@prisma/client';

export interface CreateSjItemInput {
  kodeItem: string;
  keterangan?: string;
  satuan?: string;
  qty: number;
  soDetailId?: number;
}

export interface CreateSjInput {
  tglSj: string;
  kodeGudang: string;
  kodePelanggan: string;
  soId?: number;
  noPoPelanggan?: string;
  alamatKirim?: string;
  caraKirim?: string;
  noKendaraan?: string;
  keterangan?: string;
  items: CreateSjItemInput[];
}

export async function createSuratJalanAction(input: CreateSjInput) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  if (!input.kodePelanggan) {
    return { success: false, error: 'Pelanggan wajib dipilih.' };
  }
  if (!input.kodeGudang) {
    return { success: false, error: 'Gudang wajib dipilih.' };
  }
  if (!input.items || input.items.length === 0) {
    return { success: false, error: 'Daftar item barang tidak boleh kosong.' };
  }

  const tglSj = new Date(input.tglSj);
  const noSj = await generateNoBukti('SJ', tglSj);

  // Jalankan dalam transaksi Prisma
  const sj = await db.$transaction(async (tx) => {
    const newSj = await tx.suratJalan.create({
      data: {
        noSj,
        tglSj,
        kodeGudang: input.kodeGudang,
        kodePelanggan: input.kodePelanggan,
        soId: input.soId || null,
        noPoPelanggan: input.noPoPelanggan,
        alamatKirim: input.alamatKirim,
        caraKirim: input.caraKirim,
        noKendaraan: input.noKendaraan,
        keterangan: input.keterangan,
        createdBy: user.username,
        details: {
          create: input.items.map((it, idx) => ({
            noUrut: idx + 1,
            kodeItem: it.kodeItem,
            keterangan: it.keterangan || null,
            satuan: it.satuan || 'PCS',
            qty: it.qty,
            qtyTertagih: 0,
            qtyRetur: 0,
            soDetailId: it.soDetailId || null,
          })),
        },
      },
      include: { details: true },
    });

    // Update qty terkirim di Sales Order jika terhubung
    if (input.soId) {
      for (const it of input.items) {
        if (it.soDetailId) {
          await tx.salesOrderDetail.update({
            where: { id: it.soDetailId },
            data: { qtyTerkirim: { increment: it.qty } },
          });
        }
      }
    }

    // Catat mutasi stok pengeluaran barang (Kartu Item / Dokumen Stok)
    for (const d of newSj.details) {
      await tx.kartuItem.create({
        data: {
          kodeItem: d.kodeItem,
          kodeGudang: input.kodeGudang,
          tgl: tglSj,
          jenis: JenisMutasi.surat_jalan,
          refId: newSj.id,
          noBukti: noSj,
          keterangan: `Pengiriman ke ${input.kodePelanggan} via SJ ${noSj}`,
          qtyMasuk: 0,
          qtyKeluar: d.qty,
          hpp: 0,
          nilaiMasuk: 0,
          nilaiKeluar: 0,
        },
      });

      // Update stok_item agregat
      await tx.stokItem.upsert({
        where: {
          kodeItem_kodeGudang: {
            kodeItem: d.kodeItem,
            kodeGudang: input.kodeGudang,
          },
        },
        update: {
          qty: { decrement: d.qty },
        },
        create: {
          kodeItem: d.kodeItem,
          kodeGudang: input.kodeGudang,
          qty: -d.qty,
        },
      });
    }

    return newSj;
  });

  revalidatePath('/penjualan/surat-jalan');
  if (input.soId) revalidatePath(`/penjualan/sales-order/${input.soId}`);
  return { success: true, id: sj.id, noSj: sj.noSj };
}

/**
 * Fitur Auto Create Invoice dari Surat Jalan (sesuai Krishand Invoicing)
 */
export async function autoCreateInvoiceFromSjAction(sjId: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  const sj = await db.suratJalan.findUnique({
    where: { id: sjId },
    include: {
      pelanggan: true,
      so: true,
      details: {
        include: { item: true, soDetail: true },
      },
    },
  });

  if (!sj) return { success: false, error: 'Surat Jalan tidak ditemukan' };
  if (sj.invoiceId) {
    return { success: false, error: 'Surat Jalan ini sudah memiliki Invoice terbit.' };
  }

  const pref = await db.preferensi.findFirst();
  const tarifPpn = Number(pref?.tarifPpn || 12);
  const pakaiDppNilaiLain = Boolean(pref?.pakaiDppNilaiLain ?? true);
  const tglInvoice = new Date();

  // Hitung jatuh tempo berdasarkan TOP pelanggan
  const tglJatuhTempo = new Date(tglInvoice);
  if (sj.pelanggan.kodeTop) {
    const top = await db.top.findUnique({ where: { kode: sj.pelanggan.kodeTop } });
    if (top && top.jumlahHari > 0) {
      tglJatuhTempo.setDate(tglJatuhTempo.getDate() + top.jumlahHari);
    }
  }

  // Siapkan baris item invoice
  let subtotal = 0;
  const invDetailsData = sj.details.map((d, idx) => {
    // Ambil harga dari SO jika ada, atau master item
    const hargaSatuan = d.soDetail ? Number(d.soDetail.hargaSatuan) : Number(d.item.hargaJual1);
    const diskonPersen = d.soDetail ? Number(d.soDetail.diskonPersen) : 0;
    const diskonNominal = (hargaSatuan * Number(d.qty) * diskonPersen) / 100;
    const jumlah = hargaSatuan * Number(d.qty) - diskonNominal;
    subtotal += jumlah;

    return {
      noUrut: idx + 1,
      kodeItem: d.kodeItem,
      keterangan: d.keterangan || d.item.nama,
      satuan: d.satuan || d.item.satuan,
      qty: d.qty,
      hargaSatuan,
      diskonPersen,
      diskon: diskonNominal,
      jumlah,
      sjDetailId: d.id,
    };
  });

  const isPpn = sj.so ? sj.so.isPpn : true;
  const isIncPpn = sj.so ? sj.so.isIncPpn : false;

  let dpp = subtotal;
  let ppn = 0;
  if (isPpn) {
    if (isIncPpn) {
      dpp = subtotal / (1 + tarifPpn / 100);
      ppn = subtotal - dpp;
    } else {
      ppn = (dpp * tarifPpn) / 100;
    }
  }
  const dppNilaiLain = pakaiDppNilaiLain ? (dpp * 11) / 12 : 0;
  const total = dpp + ppn;

  const noInvoice = await generateNoBukti('INV', tglInvoice);

  const invoice = await db.$transaction(async (tx) => {
    const newInv = await tx.invoice.create({
      data: {
        noInvoice,
        tglInvoice,
        kodePelanggan: sj.kodePelanggan,
        soId: sj.soId || null,
        noPoPelanggan: sj.noPoPelanggan,
        kodeTop: sj.pelanggan.kodeTop,
        tglJatuhTempo,
        isPpn,
        isIncPpn,
        tarifPpn,
        subtotal,
        diskon: 0,
        dpp,
        dppNilaiLain,
        ppn,
        total,
        isPaid: false,
        catatan: `Diterbitkan otomatis dari Surat Jalan ${sj.noSj}`,
        createdBy: user.username,
        details: {
          create: invDetailsData,
        },
      },
    });

    // Hubungkan Surat Jalan ke Invoice
    await tx.suratJalan.update({
      where: { id: sjId },
      data: { invoiceId: newInv.id },
    });

    // Update qty tertagih di sj detail
    for (const d of sj.details) {
      await tx.suratJalanDetail.update({
        where: { id: d.id },
        data: { qtyTertagih: d.qty },
      });
    }

    // Catat piutang baru di histori_piutang
    await tx.historiPiutang.create({
      data: {
        kodePelanggan: sj.kodePelanggan,
        tgl: tglInvoice,
        jenis: 'invoice',
        noBukti: noInvoice,
        keterangan: `Invoice Penjualan No. ${noInvoice} (SJ: ${sj.noSj})`,
        debet: total,
        kredit: 0,
        invoiceId: newInv.id,
      },
    });

    return newInv;
  });

  revalidatePath('/penjualan/surat-jalan');
  revalidatePath(`/penjualan/surat-jalan/${sjId}`);
  revalidatePath('/penjualan/invoice');
  revalidatePath('/piutang/kartu');

  return { success: true, invoiceId: invoice.id, noInvoice: invoice.noInvoice };
}
