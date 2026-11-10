'use server';

import fs from 'node:fs';
import { revalidatePath } from 'next/cache';
import MDBReader from 'mdb-reader';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { JenisHistori, JenisMutasi, StatusDokumen } from '@prisma/client';

export interface ImportSummaryItem {
  modul: string;
  tabelMdb: string;
  jumlah: number;
}

export interface ImportResult {
  success: boolean;
  error?: string;
  summary?: ImportSummaryItem[];
}

function str(v: unknown, maxLen?: number): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s) return null;
  return maxLen ? s.slice(0, maxLen) : s;
}

function num(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function dt(v: unknown, fallback: Date = new Date()): Date {
  if (v instanceof Date && !isNaN(v.getTime())) {
    if (v.getFullYear() < 1900) {
      const fixed = new Date(v);
      fixed.setFullYear(v.getFullYear() + 1000);
      return fixed;
    }
    return v;
  }
  if (typeof v === 'string' || typeof v === 'number') {
    const d = new Date(v);
    if (!isNaN(d.getTime())) {
      if (d.getFullYear() < 1900) {
        d.setFullYear(d.getFullYear() + 1000);
      }
      return d;
    }
  }
  return fallback;
}

function readTableSafe(reader: MDBReader, name: string): Record<string, unknown>[] {
  try {
    const names = reader.getTableNames();
    const found = names.find((n) => n.toLowerCase() === name.toLowerCase());
    if (!found) return [];
    return reader.getTable(found).getData() as Record<string, unknown>[];
  } catch {
    return [];
  }
}

async function clearExistingBusinessData() {
  await db.kartuItem.deleteMany({});
  await db.stokItem.deleteMany({});
  await db.dokumenStokDetail.deleteMany({});
  await db.dokumenStok.deleteMany({});

  await db.pembayaranPiutangDetail.deleteMany({});
  await db.pembayaranPiutang.deleteMany({});
  await db.historiPiutang.deleteMany({});
  await db.notaKreditDetail.deleteMany({});
  await db.notaKredit.deleteMany({});
  await db.returJualDetail.deleteMany({});
  await db.returJual.deleteMany({});
  await db.fakturPajakDetail.deleteMany({});
  await db.fakturPajak.deleteMany({});
  await db.kwitansi.deleteMany({});
  await db.invoiceDetail.deleteMany({});
  await db.suratJalanDetail.deleteMany({});
  await db.suratJalan.deleteMany({});
  await db.invoice.deleteMany({});
  await db.salesOrderDetail.deleteMany({});
  await db.salesOrder.deleteMany({});

  await db.pembayaranHutangDetail.deleteMany({});
  await db.pembayaranHutang.deleteMany({});
  await db.historiHutang.deleteMany({});
  await db.notaDebetDetail.deleteMany({});
  await db.notaDebet.deleteMany({});
  await db.returBeliDetail.deleteMany({});
  await db.returBeli.deleteMany({});
  await db.fakturMasukan.deleteMany({});
  await db.invoiceBeliDetail.deleteMany({});
  await db.invoiceBeli.deleteMany({});
  await db.btbDetail.deleteMany({});
  await db.btb.deleteMany({});
  await db.purchaseOrderDetail.deleteMany({});
  await db.purchaseOrder.deleteMany({});

  await db.alamatKirim.deleteMany({});
  await db.item.deleteMany({});
  await db.subGroupItem.deleteMany({});
  await db.groupItem.deleteMany({});
  await db.pelanggan.deleteMany({});
  await db.supplier.deleteMany({});
  await db.gudang.deleteMany({});
  await db.salesman.deleteMany({});
  await db.proyek.deleteMany({});
  await db.perkiraan.deleteMany({});
  await db.top.deleteMany({});
  await db.nomorSeriFp.deleteMany({});
}

async function processMdbBuffer(buf: Buffer, clearExisting = true): Promise<ImportResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Unauthorized' };

  let reader: MDBReader;
  try {
    reader = new MDBReader(buf);
  } catch (e: unknown) {
    return {
      success: false,
      error: `File bukan database Microsoft Access (.mdb / .accdb) yang valid: ${e instanceof Error ? e.message : String(e)}`,
    };
  }

  const summary: ImportSummaryItem[] = [];

  try {
    if (clearExisting) {
      await clearExistingBusinessData();
    }

    // 1. Perusahaan & Tanda Tangan
    const perusahaanRows = readTableSafe(reader, 'tblPerusahaan');
    if (perusahaanRows.length > 0) {
      const p = perusahaanRows[0];
      await db.perusahaan.upsert({
        where: { id: 1 },
        update: {
          namaPerusahaan: str(p.NamaPerusahaan, 150) || 'PT PERUSAHAAN',
          alamat: str(p.AlamatPerusahaan) || str(p.Alamat),
          kota: str(p.KotaPerusahaan, 60) || str(p.Kota, 60),
          kodePos: str(p.KodePosPerusahaan, 10) || str(p.KodePos, 10),
          noTelp: str(p.NoTelp, 40),
          noFax: str(p.NoFax, 40),
          noHp: str(p.NoHP, 40),
          email: str(p.Email, 100),
          website: str(p.AlamatURL, 100),
          namaPkp: str(p.NamaPKP, 150),
          npwp: str(p.NPWP, 25),
          nppkp: str(p.NPPKP, 30),
          kpp: str(p.KPP, 100),
          kodeKlu: str(p.KodeKLU, 10),
          jenisUsaha: str(p.JenisUsaha, 100),
        },
        create: {
          id: 1,
          namaPerusahaan: str(p.NamaPerusahaan, 150) || 'PT PERUSAHAAN',
          alamat: str(p.AlamatPerusahaan) || str(p.Alamat),
          kota: str(p.KotaPerusahaan, 60) || str(p.Kota, 60),
          kodePos: str(p.KodePosPerusahaan, 10) || str(p.KodePos, 10),
          noTelp: str(p.NoTelp, 40),
          noFax: str(p.NoFax, 40),
          noHp: str(p.NoHP, 40),
          email: str(p.Email, 100),
          website: str(p.AlamatURL, 100),
          namaPkp: str(p.NamaPKP, 150),
          npwp: str(p.NPWP, 25),
          nppkp: str(p.NPPKP, 30),
          kpp: str(p.KPP, 100),
          kodeKlu: str(p.KodeKLU, 10),
          jenisUsaha: str(p.JenisUsaha, 100),
        },
      });
      summary.push({ modul: 'Profil Perusahaan', tabelMdb: 'tblPerusahaan', jumlah: 1 });
    }

    const ttdRows = readTableSafe(reader, 'tblTandaTangan');
    for (const r of ttdRows) {
      const jenisFormulir = str(r.JenisFormulir, 30);
      const nama = str(r.TandaTangan, 100);
      if (!jenisFormulir || !nama) continue;
      await db.tandaTangan.upsert({
        where: { jenisFormulir },
        update: { nama, jabatan: str(r.Jabatan, 60), lokasi: str(r.LokasiTandaTangan, 60) },
        create: { jenisFormulir, nama, jabatan: str(r.Jabatan, 60), lokasi: str(r.LokasiTandaTangan, 60) },
      });
    }

    // 2. TOP (Term of Payment)
    const topRows = readTableSafe(reader, 'tblTOP');
    let topCount = 0;
    for (const r of topRows) {
      const kode = str(r.KodeTOP, 10);
      if (!kode) continue;
      await db.top.upsert({
        where: { kode },
        update: { nama: str(r.TermOfPayment, 60) || kode, jumlahHari: Math.round(num(r.JlhHariJt)) },
        create: { kode, nama: str(r.TermOfPayment, 60) || kode, jumlahHari: Math.round(num(r.JlhHariJt)) },
      });
      topCount++;
    }
    if (topCount > 0) summary.push({ modul: 'Term of Payment (TOP)', tabelMdb: 'tblTOP', jumlah: topCount });

    const allTops = await db.top.findMany({ select: { kode: true } });
    const topCodeMap = new Map<string, string>(allTops.map((t) => [t.kode.toLowerCase(), t.kode]));

    // 3. Gudang
    const gudangRows = readTableSafe(reader, 'tblGudang');
    let gudangCount = 0;
    for (const r of gudangRows) {
      const kode = str(r.KodeGudang, 10);
      if (!kode) continue;
      await db.gudang.upsert({
        where: { kode },
        update: {
          nama: str(r.NamaGudang, 60) || kode,
          lokasi: str(r.Lokasi),
          pic: str(r.PersonInCharge, 60),
          isDefault: Boolean(r.IsDefault),
        },
        create: {
          kode,
          nama: str(r.NamaGudang, 60) || kode,
          lokasi: str(r.Lokasi),
          pic: str(r.PersonInCharge, 60),
          isDefault: Boolean(r.IsDefault),
        },
      });
      gudangCount++;
    }
    if (gudangCount > 0) summary.push({ modul: 'Master Gudang', tabelMdb: 'tblGudang', jumlah: gudangCount });

    let allGudangs = await db.gudang.findMany({ select: { kode: true, isDefault: true } });
    if (allGudangs.length === 0) {
      await db.gudang.create({
        data: { kode: 'UTAMA', nama: 'Gudang Utama', isDefault: true },
      });
      allGudangs = await db.gudang.findMany({ select: { kode: true, isDefault: true } });
    }
    const gudangCodeMap = new Map<string, string>(allGudangs.map((g) => [g.kode.toLowerCase(), g.kode]));
    const defaultGudangKode = (allGudangs.find((g) => g.isDefault) || allGudangs[0]).kode;

    // 4. Salesman & Proyek & Perkiraan
    const salesRows = readTableSafe(reader, 'tblSalesman');
    let salesCount = 0;
    for (const r of salesRows) {
      const kode = str(r.KodeSales, 10);
      if (!kode) continue;
      await db.salesman.upsert({
        where: { kode },
        update: { nama: str(r.NamaSales, 60) || kode },
        create: { kode, nama: str(r.NamaSales, 60) || kode },
      });
      salesCount++;
    }
    if (salesCount > 0) summary.push({ modul: 'Master Salesman', tabelMdb: 'tblSalesman', jumlah: salesCount });

    const proyekRows = readTableSafe(reader, 'tblProyek');
    let proyekCount = 0;
    for (const r of proyekRows) {
      const kode = str(r.KodeProyek, 15);
      if (!kode) continue;
      await db.proyek.upsert({
        where: { kode },
        update: { nama: str(r.Proyek, 100) || kode },
        create: { kode, nama: str(r.Proyek, 100) || kode },
      });
      proyekCount++;
    }
    if (proyekCount > 0) summary.push({ modul: 'Master Proyek', tabelMdb: 'tblProyek', jumlah: proyekCount });

    const perkRows = readTableSafe(reader, 'tblPerkiraan');
    let perkCount = 0;
    for (const r of perkRows) {
      const noPerkiraan = str(r.NoPerkiraan, 20);
      if (!noPerkiraan) continue;
      await db.perkiraan.upsert({
        where: { noPerkiraan },
        update: {
          nama: str(r.NamaPerkiraan, 100) || noPerkiraan,
          kodeMataUang: str(r.KodeMataUang, 5),
          isKasBank: Boolean(r.IsKasBank),
        },
        create: {
          noPerkiraan,
          nama: str(r.NamaPerkiraan, 100) || noPerkiraan,
          kodeMataUang: str(r.KodeMataUang, 5),
          isKasBank: Boolean(r.IsKasBank),
        },
      });
      perkCount++;
    }
    if (perkCount > 0) summary.push({ modul: 'Bagan Akun (COA)', tabelMdb: 'tblPerkiraan', jumlah: perkCount });

    // 5. Pelanggan
    const pelangganRows = readTableSafe(reader, 'tblPelanggan');
    let pelCount = 0;
    for (const r of pelangganRows) {
      const kode = str(r.KodePelanggan, 15);
      if (!kode) continue;
      const rawTop = str(r.KodeTOP, 10);
      const validTop = rawTop ? topCodeMap.get(rawTop.toLowerCase()) || null : null;
      await db.pelanggan.upsert({
        where: { kode },
        update: {
          nama: str(r.NamaPelanggan, 150) || kode,
          alamat: str(r.AlamatPelanggan),
          noTelp: str(r.NoTelpPelanggan, 40),
          noFax: str(r.NoFaxPelanggan, 40),
          email: str(r.EmailPelanggan, 100),
          contactPerson: str(r.ContactPerson, 60),
          jabatanContact: str(r.Jabatan, 60),
          noHpContact: str(r.NoHPContact, 40),
          namaWp: str(r.NamaWP, 150),
          alamatWp: str(r.AlamatWP),
          npwp: str(r.NPWPWP, 25),
          noKtp: str(r.NoKTP, 20),
          kodeTransaksiFp: str(r.KodeTrans, 2) || '01',
          kodeTop: validTop,
          maxPiutang: num(r.MaxPiutang),
          tingkatHarga: Math.max(1, Math.round(num(r.TingkatHargaJual, 1))),
          diskonPersen: num(r.DiscHarga),
          aktif: !Boolean(r.IsNonAktif),
          keterangan: str(r.Keterangan),
        },
        create: {
          kode,
          nama: str(r.NamaPelanggan, 150) || kode,
          alamat: str(r.AlamatPelanggan),
          noTelp: str(r.NoTelpPelanggan, 40),
          noFax: str(r.NoFaxPelanggan, 40),
          email: str(r.EmailPelanggan, 100),
          contactPerson: str(r.ContactPerson, 60),
          jabatanContact: str(r.Jabatan, 60),
          noHpContact: str(r.NoHPContact, 40),
          namaWp: str(r.NamaWP, 150),
          alamatWp: str(r.AlamatWP),
          npwp: str(r.NPWPWP, 25),
          noKtp: str(r.NoKTP, 20),
          kodeTransaksiFp: str(r.KodeTrans, 2) || '01',
          kodeTop: validTop,
          maxPiutang: num(r.MaxPiutang),
          tingkatHarga: Math.max(1, Math.round(num(r.TingkatHargaJual, 1))),
          diskonPersen: num(r.DiscHarga),
          aktif: !Boolean(r.IsNonAktif),
          keterangan: str(r.Keterangan),
        },
      });
      pelCount++;
    }
    if (pelCount > 0) summary.push({ modul: 'Master Pelanggan', tabelMdb: 'tblPelanggan', jumlah: pelCount });

    const allPelanggans = await db.pelanggan.findMany({ select: { kode: true } });
    const pelangganCodeMap = new Map<string, string>(allPelanggans.map((p) => [p.kode.toLowerCase(), p.kode]));

    // 6. Supplier
    const supplierRows = readTableSafe(reader, 'tblSupplier');
    let supCount = 0;
    for (const r of supplierRows) {
      const kode = str(r.KodeSupplier, 15);
      if (!kode) continue;
      const rawTop = str(r.KodeTOP, 10);
      const validTop = rawTop ? topCodeMap.get(rawTop.toLowerCase()) || null : null;
      await db.supplier.upsert({
        where: { kode },
        update: {
          nama: str(r.NamaSupplier, 150) || kode,
          alamat: str(r.AlamatSupplier),
          noTelp: str(r.TelpSupplier, 40),
          noFax: str(r.FaxSupplier, 40),
          email: str(r.EmailSupplier, 100),
          contactPerson: str(r.ContactPerson, 60),
          noHpContact: str(r.NoHPContact, 40),
          namaWp: str(r.NamaWP, 150),
          alamatWp: str(r.AlamatWP),
          npwp: str(r.NPWPWP, 25),
          isPkp: r.IsPKP !== undefined ? Boolean(r.IsPKP) : true,
          kodeTop: validTop,
          keterangan: str(r.Keterangan),
        },
        create: {
          kode,
          nama: str(r.NamaSupplier, 150) || kode,
          alamat: str(r.AlamatSupplier),
          noTelp: str(r.TelpSupplier, 40),
          noFax: str(r.FaxSupplier, 40),
          email: str(r.EmailSupplier, 100),
          contactPerson: str(r.ContactPerson, 60),
          noHpContact: str(r.NoHPContact, 40),
          namaWp: str(r.NamaWP, 150),
          alamatWp: str(r.AlamatWP),
          npwp: str(r.NPWPWP, 25),
          isPkp: r.IsPKP !== undefined ? Boolean(r.IsPKP) : true,
          kodeTop: validTop,
          keterangan: str(r.Keterangan),
        },
      });
      supCount++;
    }
    if (supCount > 0) summary.push({ modul: 'Master Supplier', tabelMdb: 'tblSupplier', jumlah: supCount });

    const allSuppliers = await db.supplier.findMany({ select: { kode: true } });
    const supplierCodeMap = new Map<string, string>(allSuppliers.map((s) => [s.kode.toLowerCase(), s.kode]));

    // 7. Group Item, SubGroup Item & Master Barang / Item
    const groupRows = readTableSafe(reader, 'tblGroupItem');
    const groupIdMap = new Map<number, number>();
    for (const r of groupRows) {
      const mdbGroupId = Math.round(num(r.IDGroupItem, 0));
      const nama = str(r.GroupItem, 60);
      if (!mdbGroupId || !nama) continue;
      const g = await db.groupItem.upsert({
        where: { nama },
        update: { noPerkiraan: str(r.NoPerkiraan, 20) },
        create: { nama, noPerkiraan: str(r.NoPerkiraan, 20) },
      });
      groupIdMap.set(mdbGroupId, g.id);
    }

    const subGroupRows = readTableSafe(reader, 'tblSubGroupItem');
    const subGroupIdMap = new Map<number, number>();
    for (const r of subGroupRows) {
      const mdbSubId = Math.round(num(r.IDSubGroupItem, 0));
      const mdbGroupId = Math.round(num(r.IDGroupItem, 0));
      const nama = str(r.SubGroupItem, 60);
      const groupId = groupIdMap.get(mdbGroupId);
      if (!mdbSubId || !groupId || !nama) continue;
      const sg = await db.subGroupItem.upsert({
        where: { groupId_nama: { groupId, nama } },
        update: {},
        create: { groupId, nama },
      });
      subGroupIdMap.set(mdbSubId, sg.id);
    }

    const itemRows = readTableSafe(reader, 'tblItem');
    let itemCount = 0;
    for (const r of itemRows) {
      const kode = str(r.KodeItem, 25);
      if (!kode) continue;
      const mdbGroupId = Math.round(num(r.IDGroupItem, 0));
      const mdbSubId = Math.round(num(r.IDSubGroupItem, 0));
      const groupId = mdbGroupId ? groupIdMap.get(mdbGroupId) ?? null : null;
      const subGroupId = mdbSubId ? subGroupIdMap.get(mdbSubId) ?? null : null;

      await db.item.upsert({
        where: { kode },
        update: {
          nama: str(r.NamaItem, 150) || kode,
          satuan: str(r.KodeSatuan, 15) || 'PCS',
          hargaJual1: num(r.HargaJual),
          hargaJual2: num(r.HargaJual2),
          hargaJual3: num(r.HargaJual3),
          hargaJual4: num(r.HargaJual4),
          hargaJual5: num(r.HargaJual5),
          groupId,
          subGroupId,
          isInventory: r.IsInventory !== undefined ? Boolean(r.IsInventory) : true,
          kodeSupplier: str(r.KodeSupplier, 15),
          keterangan: str(r.Ket),
        },
        create: {
          kode,
          nama: str(r.NamaItem, 150) || kode,
          satuan: str(r.KodeSatuan, 15) || 'PCS',
          hargaJual1: num(r.HargaJual),
          hargaJual2: num(r.HargaJual2),
          hargaJual3: num(r.HargaJual3),
          hargaJual4: num(r.HargaJual4),
          hargaJual5: num(r.HargaJual5),
          groupId,
          subGroupId,
          isInventory: r.IsInventory !== undefined ? Boolean(r.IsInventory) : true,
          kodeSupplier: str(r.KodeSupplier, 15),
          keterangan: str(r.Ket),
        },
      });
      itemCount++;
    }
    if (itemCount > 0) summary.push({ modul: 'Master Barang / Item', tabelMdb: 'tblItem', jumlah: itemCount });

    const allItems = await db.item.findMany({ select: { kode: true, satuan: true } });
    const itemCodeMap = new Map<string, { kode: string; satuan: string }>(
      allItems.map((i) => [i.kode.toLowerCase(), { kode: i.kode, satuan: i.satuan }])
    );

    // 8. Sales Order (tblSOMain + tblSODetail)
    const soMainRows = readTableSafe(reader, 'tblSOMain');
    const soDetailRows = readTableSafe(reader, 'tblSODetail');
    const soMap = new Map<string, number>();
    let soCount = 0;
    for (const r of soMainRows) {
      const noSo = str(r.NoSO, 30);
      const rawPel = str(r.KodePelanggan, 15);
      if (!noSo || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      if (!kodePelanggan) continue;

      const existing = await db.salesOrder.findUnique({ where: { noSo } });
      if (existing) {
        soMap.set(noSo.toLowerCase(), existing.id);
        continue;
      }

      const details = soDetailRows.filter((d) => str(d.NoSO, 30)?.toLowerCase() === noSo.toLowerCase());
      const validDetails = [];
      for (let i = 0; i < details.length; i++) {
        const d = details[i];
        const rawItem = str(d.KodeItem, 25);
        if (!rawItem) continue;
        const itemInfo = itemCodeMap.get(rawItem.toLowerCase());
        if (!itemInfo) continue;
        validDetails.push({
          noUrut: Math.round(num(d.NoUrut, i + 1)),
          kodeItem: itemInfo.kode,
          keterangan: str(d.KetBarang),
          satuan: str(d.Satuan, 15) || itemInfo.satuan,
          qty: num(d.JlhUnitOrder, 1),
          qtyTerkirim: num(d.JlhUnitTerima, 0),
          hargaSatuan: num(d.HargaSatuan),
          diskonPersen: num(d.PersenDisc),
          diskon: num(d.Disc),
          jumlah: num(d.HargaJual, num(d.JlhUnitOrder, 1) * num(d.HargaSatuan)),
          tglKirim: d.TglKirim ? dt(d.TglKirim) : null,
        });
      }

      const subtotal = num(r.TotalHargaJual);
      const diskon = num(r.JumlahDiscount);
      const uangMuka = num(r.UangMuka);
      const dpp = Math.max(0, subtotal - diskon - uangMuka);
      const ppn = num(r.PPN);
      const total = num(r.TotalSO, dpp + ppn + num(r.OngkosAngkut));

      const created = await db.salesOrder.create({
        data: {
          noSo,
          tglSo: dt(r.TglSO),
          kodePelanggan,
          noPoPelanggan: str(r.NoPO, 50),
          tglPo: r.TglPO ? dt(r.TglPO) : null,
          kodeTop: str(r.KodeTOP, 10),
          kodeSales: str(r.KodeSales, 10),
          alamatKirim: str(r.AlamatKirim),
          tglKirim: r.TglKirim ? dt(r.TglKirim) : null,
          namaPemesan: str(r.NamaPemesan, 60),
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          isPpn: ppn > 0,
          tarifPpn: num(r.TarifPPN, 10),
          subtotal,
          diskonPersen: num(r.PersenDiscount),
          diskon,
          uangMuka,
          dpp,
          ppn,
          ongkosKirim: num(r.OngkosAngkut),
          total,
          keterangan: str(r.Ket),
          status: r.IsVoid ? StatusDokumen.void : StatusDokumen.posted,
          isClosed: Boolean(r.IsClosed),
          createdBy: str(r.UserCreated, 30) || user.username,
          details: { create: validDetails },
        },
      });
      soMap.set(noSo.toLowerCase(), created.id);
      soCount++;
    }
    if (soCount > 0) summary.push({ modul: 'Sales Order (SO)', tabelMdb: 'tblSOMain + tblSODetail', jumlah: soCount });

    // 9. Invoice Penjualan (tblInvoiceMain + tblInvoiceDetail)
    const invMainRows = readTableSafe(reader, 'tblInvoiceMain');
    const invDetailRows = readTableSafe(reader, 'tblInvoiceDetail');
    const invMap = new Map<string, number>();
    let invCount = 0;
    for (const r of invMainRows) {
      const noInvoice = str(r.NoInvoice, 30);
      const rawPel = str(r.KodePelanggan, 15);
      if (!noInvoice || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      if (!kodePelanggan) continue;

      const existing = await db.invoice.findUnique({ where: { noInvoice } });
      if (existing) {
        invMap.set(noInvoice.toLowerCase(), existing.id);
        continue;
      }

      const details = invDetailRows.filter((d) => str(d.NoInvoice, 30)?.toLowerCase() === noInvoice.toLowerCase());
      const validDetails = [];
      for (let i = 0; i < details.length; i++) {
        const d = details[i];
        const rawItem = str(d.KodeItem, 25);
        if (!rawItem) continue;
        const itemInfo = itemCodeMap.get(rawItem.toLowerCase());
        if (!itemInfo) continue;
        validDetails.push({
          noUrut: Math.round(num(d.NoUrut, i + 1)),
          kodeItem: itemInfo.kode,
          keterangan: str(d.KetBarang),
          satuan: str(d.Satuan, 15) || itemInfo.satuan,
          qty: num(d.Kuantum, 1),
          hargaSatuan: num(d.HargaSatuan),
          diskonPersen: num(d.PersenDisc),
          diskon: num(d.JlhDisc, num(d.Disc)),
          jumlah: num(d.HargaJual, num(d.Kuantum, 1) * num(d.HargaSatuan)),
        });
      }

      const subtotal = num(r.TotalHargaJual);
      const diskon = num(r.JumlahDiscount);
      const uangMuka = num(r.UangMuka);
      const dpp = Math.max(0, subtotal - diskon - uangMuka);
      const ppn = num(r.PPNRp, num(r.PPN));
      const total = num(r.TotalInvoice, dpp + ppn + num(r.OngkosKirim) + num(r.Materai));
      const noSoRef = str(r.NoSO, 30);
      const soId = noSoRef ? soMap.get(noSoRef.toLowerCase()) || null : null;

      const created = await db.invoice.create({
        data: {
          noInvoice,
          tglInvoice: dt(r.TglInvoice),
          kodePelanggan,
          soId,
          noPoPelanggan: str(r.NoPO, 50),
          tglPo: r.TglPO ? dt(r.TglPO) : null,
          kodeTop: str(r.KodeTOP, 10),
          tglJatuhTempo: dt(r.TglJt, dt(r.TglInvoice)),
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          kurs: num(r.KursInvoice, 1),
          kursPajak: num(r.KursPajak, 1),
          kodeSales: str(r.KodeSales, 10),
          kodeProyek: str(r.KodeProyek, 15),
          isPpn: ppn > 0,
          isIncPpn: Boolean(r.IsIncPPN),
          isJasa: Boolean(r.IsJasa),
          isSaldoAwal: Boolean(r.IsSaldoAwal),
          tarifPpn: num(r.TarifPPN, 10),
          subtotal,
          diskonPersen: num(r.PersenDiscount),
          diskon,
          uangMuka,
          dpp,
          dppNilaiLain: 0,
          ppn,
          tarifPph22: num(r.TarifPPh22),
          pph22: num(r.PPh22),
          ongkosKirim: num(r.OngkosKirim),
          materai: num(r.Materai),
          total,
          akumBayar: num(r.AkumBayar),
          akumPotongan: num(r.Potongan),
          akumNotaKredit: num(r.NotaKredit),
          isPaid: Boolean(r.IsPaid),
          ketBayar: str(r.KetBayar),
          catatan: str(r.Catatan),
          status: r.IsVoid ? StatusDokumen.void : StatusDokumen.posted,
          createdBy: str(r.UserCreated, 30) || user.username,
          details: { create: validDetails },
        },
      });
      invMap.set(noInvoice.toLowerCase(), created.id);
      invCount++;
    }
    if (invCount > 0) summary.push({ modul: 'Invoice Penjualan', tabelMdb: 'tblInvoiceMain + tblInvoiceDetail', jumlah: invCount });

    // 10. Surat Jalan (tblSJMain + tblSJDetail)
    const sjMainRows = readTableSafe(reader, 'tblSJMain');
    const sjDetailRows = readTableSafe(reader, 'tblSJDetail');
    let sjCount = 0;
    for (const r of sjMainRows) {
      const noSj = str(r.NoSJ, 30);
      const rawGudang = str(r.KodeGudang, 10);
      const rawPel = str(r.KodePelanggan, 15);
      if (!noSj || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      const kodeGudang = (rawGudang ? gudangCodeMap.get(rawGudang.toLowerCase()) : null) || defaultGudangKode;
      if (!kodePelanggan || !kodeGudang) continue;

      const existing = await db.suratJalan.findUnique({ where: { noSj } });
      if (existing) continue;

      const details = sjDetailRows.filter((d) => str(d.NoSJ, 30)?.toLowerCase() === noSj.toLowerCase());
      const validDetails = [];
      for (let i = 0; i < details.length; i++) {
        const d = details[i];
        const rawItem = str(d.KodeItem, 25);
        if (!rawItem) continue;
        const itemInfo = itemCodeMap.get(rawItem.toLowerCase());
        if (!itemInfo) continue;
        validDetails.push({
          noUrut: Math.round(num(d.NoUrut, i + 1)),
          kodeItem: itemInfo.kode,
          keterangan: str(d.Keterangan),
          satuan: itemInfo.satuan,
          qty: num(d.JlhItem, 1),
          qtyRetur: num(d.AkumRetur, 0),
          hpp: num(d.HPP),
          totalHpp: num(d.TotalHPP),
        });
      }

      const noSoRef = str(r.NoSO, 30);
      const noInvRef = str(r.NoInvoice, 30);

      await db.suratJalan.create({
        data: {
          noSj,
          tglSj: dt(r.TglSJ),
          kodeGudang,
          kodePelanggan,
          soId: noSoRef ? soMap.get(noSoRef.toLowerCase()) || null : null,
          invoiceId: noInvRef ? invMap.get(noInvRef.toLowerCase()) || null : null,
          noPoPelanggan: str(r.NoPOPelanggan, 50),
          alamatKirim: str(r.AlamatSJ),
          noKendaraan: str(r.NoKendaraan, 20),
          kodeSales: str(r.KodeSales, 10),
          keterangan: str(r.Keterangan),
          createdBy: str(r.UserCreated, 30) || user.username,
          details: { create: validDetails },
        },
      });
      sjCount++;
    }
    if (sjCount > 0) summary.push({ modul: 'Surat Jalan (SJ)', tabelMdb: 'tblSJMain + tblSJDetail', jumlah: sjCount });

    // 11. Kwitansi (tblKwitansi)
    const kwRows = readTableSafe(reader, 'tblKwitansi');
    let kwCount = 0;
    for (const r of kwRows) {
      const noKwitansi = str(r.NoKwitansi, 30);
      const rawPel = str(r.KodePelanggan, 15);
      if (!noKwitansi || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      if (!kodePelanggan) continue;

      const existing = await db.kwitansi.findUnique({ where: { noKwitansi } });
      if (existing) continue;

      const noInvRef = str(r.NoInvoice, 30);
      const terbilang = [str(r.Terbilang1), str(r.Terbilang2)].filter(Boolean).join(' ') || 'Rupiah';

      await db.kwitansi.create({
        data: {
          noKwitansi,
          tglKwitansi: dt(r.TglKwitansi),
          kodePelanggan,
          invoiceId: noInvRef ? invMap.get(noInvRef.toLowerCase()) || null : null,
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          nilai: num(r.NilaiKwitansi),
          terbilang,
          untukPembayaran: str(r.KetPembayaran) || `Pembayaran ${noKwitansi}`,
          footer: str(r.KetFooter),
          status: r.IsVoid ? StatusDokumen.void : StatusDokumen.posted,
          createdBy: str(r.UserCreated, 30) || user.username,
        },
      });
      kwCount++;
    }
    if (kwCount > 0) summary.push({ modul: 'Kwitansi', tabelMdb: 'tblKwitansi', jumlah: kwCount });

    // 12. Faktur Pajak Keluaran (tblFakturPajakMain + tblFakturPajakDetail)
    const fpMainRows = readTableSafe(reader, 'tblFakturPajakMain');
    const fpDetailRows = readTableSafe(reader, 'tblFakturPajakDetail');
    let fpCount = 0;
    for (const r of fpMainRows) {
      const noFaktur = str(r.NoFakturPajak, 25);
      const rawPel = str(r.KodeWP, 15) || str(r.KodePelanggan, 15);
      if (!noFaktur || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      if (!kodePelanggan) continue;

      const existing = await db.fakturPajak.findFirst({ where: { noFaktur } });
      if (existing) continue;

      const details = fpDetailRows.filter((d) => str(d.NoFakturPajak, 25)?.toLowerCase() === noFaktur.toLowerCase());
      const noInvRef = str(r.NoInvoice, 30);
      const rawKodeTrans = str(r.KodeTrans, 2);
      const kodeTransaksi = rawKodeTrans ? rawKodeTrans.padStart(2, '0') : '01';

      await db.fakturPajak.create({
        data: {
          noFaktur,
          tglFaktur: dt(r.TglFakturPajak),
          invoiceId: noInvRef ? invMap.get(noInvRef.toLowerCase()) || null : null,
          kodePelanggan,
          kodeTransaksi,
          kodeStatus: str(r.KodeStatus, 1) || '0',
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          kursPajak: num(r.KursPajak, 1),
          tarifPpn: num(r.PersentasePPN, 10),
          subtotal: num(r.TotalHargaJual),
          diskon: num(r.JumlahDiscount),
          uangMuka: num(r.UangMuka),
          dppValas: num(r.DPPValas),
          dpp: num(r.DPPRp),
          ppn: num(r.PPN),
          isBatal: Boolean(r.IsCancel),
          createdBy: str(r.UserCreated, 30) || user.username,
          details: {
            create: details.map((d, idx) => ({
              noUrut: Math.round(num(d.NoUrut, idx + 1)),
              kodeItem: str(d.KodeItem, 25),
              nama: str(d.KeteranganBarang) || str(d.KodeItem) || 'Item',
              satuan: str(d.Satuan, 15),
              qty: num(d.Kuantum, 1),
              hargaSatuan: num(d.HargaSatuan),
              diskon: num(d.JlhDisc),
              jumlah: num(d.HargaJual),
            })),
          },
        },
      });
      fpCount++;
    }
    if (fpCount > 0) summary.push({ modul: 'Faktur Pajak Keluaran', tabelMdb: 'tblFakturPajakMain', jumlah: fpCount });

    // 13. Retur Penjualan (tblReturJualMain + tblReturJualDetail)
    const rjMainRows = readTableSafe(reader, 'tblReturJualMain');
    const rjDetailRows = readTableSafe(reader, 'tblReturJualDetail');
    let rjCount = 0;
    for (const r of rjMainRows) {
      const noRetur = str(r.NoReturJual, 30);
      const rawPel = str(r.KodeWP, 15) || str(r.KodePelanggan, 15);
      const rawGudang = str(r.KodeGudang, 10);
      if (!noRetur || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      const kodeGudang = (rawGudang ? gudangCodeMap.get(rawGudang.toLowerCase()) : null) || defaultGudangKode;
      if (!kodePelanggan || !kodeGudang) continue;

      const existing = await db.returJual.findUnique({ where: { noRetur } });
      if (existing) continue;

      const details = rjDetailRows.filter((d) => str(d.NoReturJual, 30)?.toLowerCase() === noRetur.toLowerCase());
      const validDetails = [];
      for (let i = 0; i < details.length; i++) {
        const d = details[i];
        const rawItem = str(d.KodeItem, 25);
        if (!rawItem) continue;
        const itemInfo = itemCodeMap.get(rawItem.toLowerCase());
        if (!itemInfo) continue;
        validDetails.push({
          noUrut: Math.round(num(d.NoUrut, i + 1)),
          kodeItem: itemInfo.kode,
          keterangan: str(d.KeteranganBarang),
          satuan: str(d.Satuan, 15) || itemInfo.satuan,
          qty: num(d.Kuantum, 1),
          hargaSatuan: num(d.HargaSatuan),
          jumlah: num(d.HargaJual),
          hpp: num(d.HPP),
          totalHpp: num(d.TotalHPP),
        });
      }

      const noInvRef = str(r.NoInvoice, 30);
      const dpp = num(r.DPPReturRp, num(r.TotalHargaJual));
      const ppn = num(r.PPNRetur);

      await db.returJual.create({
        data: {
          noRetur,
          tglRetur: dt(r.TglReturJual),
          kodePelanggan,
          invoiceId: noInvRef ? invMap.get(noInvRef.toLowerCase()) || null : null,
          kodeGudang,
          noFakturPajak: str(r.NoFakturPajak, 25),
          tglFakturPajak: r.TglFakturPajak ? dt(r.TglFakturPajak) : null,
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          kursPajak: num(r.KursPajak, 1),
          tarifPpn: num(r.PersentasePPN, 10),
          subtotal: num(r.TotalHargaJual),
          dpp,
          ppn,
          total: dpp + ppn,
          createdBy: str(r.UserCreated, 30) || user.username,
          details: { create: validDetails },
        },
      });
      rjCount++;
    }
    if (rjCount > 0) summary.push({ modul: 'Retur Penjualan', tabelMdb: 'tblReturJualMain', jumlah: rjCount });

    // 14. Pembayaran Piutang (tblARPayMain + tblARPayDetail)
    const arMainRows = readTableSafe(reader, 'tblARPayMain');
    const arDetailRows = readTableSafe(reader, 'tblARPayDetail');
    let arCount = 0;
    for (const r of arMainRows) {
      const noBukti = str(r.NoBukti, 30);
      const rawPel = str(r.KodePelanggan, 15);
      if (!noBukti || !rawPel) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      if (!kodePelanggan) continue;

      const existing = await db.pembayaranPiutang.findUnique({ where: { noBukti } });
      if (existing) continue;

      const details = arDetailRows.filter((d) => str(d.NoBukti, 30)?.toLowerCase() === noBukti.toLowerCase());
      const validDetails = [];
      for (const d of details) {
        const noInv = str(d.NoInvoice, 30);
        const invoiceId = noInv ? invMap.get(noInv.toLowerCase()) : undefined;
        if (!invoiceId) continue;
        validDetails.push({
          invoiceId,
          nilaiBayar: num(d.NilaiBayar),
          nilaiPotongan: num(d.NilaiPotongan),
          keterangan: str(d.Keterangan),
        });
      }

      await db.pembayaranPiutang.create({
        data: {
          noBukti,
          tglBukti: dt(r.TglBukti),
          kodePelanggan,
          noPerkiraan: str(r.NoPerkiraan, 20),
          metodeBayar: str(r.KodeMetodeBayar, 15) || 'TRANSFER',
          noGiro: str(r.NoGiro, 40),
          tglCair: r.TglCair ? dt(r.TglCair) : null,
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          kurs: num(r.Kurs, 1),
          jumlahBayar: num(r.JumlahBayar),
          noRef: str(r.NoRef, 50),
          keterangan: str(r.Ket),
          createdBy: str(r.UserCreated, 30) || user.username,
          details: { create: validDetails },
        },
      });
      arCount++;
    }
    if (arCount > 0) summary.push({ modul: 'Pembayaran Piutang', tabelMdb: 'tblARPayMain', jumlah: arCount });

    // 15. Histori Piutang (tblHistAR)
    const histArRows = readTableSafe(reader, 'tblHistAR');
    let histArCount = 0;
    for (const r of histArRows) {
      const rawPel = str(r.KodePelanggan, 15);
      const noBukti = str(r.NoRef, 30) || str(r.NoInvoice, 30);
      if (!rawPel || !noBukti) continue;
      const kodePelanggan = pelangganCodeMap.get(rawPel.toLowerCase());
      if (!kodePelanggan) continue;

      const exists = await db.historiPiutang.findFirst({
        where: { kodePelanggan, noBukti, debet: num(r.Debet), kredit: num(r.Kredit) },
      });
      if (exists) continue;

      const jt = (str(r.JenisTrans) || '').toUpperCase();
      const jenis: JenisHistori =
        jt.includes('BYR') || jt.includes('PAY')
          ? JenisHistori.pembayaran
          : jt.includes('RET')
          ? JenisHistori.retur
          : jt.includes('NK')
          ? JenisHistori.nota_kredit
          : JenisHistori.invoice;

      const noInvRef = str(r.NoInvoice, 30);
      await db.historiPiutang.create({
        data: {
          kodePelanggan,
          tgl: dt(r.TglTrans),
          jenis,
          noBukti,
          invoiceId: noInvRef ? invMap.get(noInvRef.toLowerCase()) || null : null,
          kodeMataUang: str(r.KodeMataUang, 5) || 'IDR',
          debet: num(r.Debet),
          kredit: num(r.Kredit),
          keterangan: str(r.KetTrans),
        },
      });
      histArCount++;
    }
    if (histArCount > 0) summary.push({ modul: 'Kartu Piutang (Histori AR)', tabelMdb: 'tblHistAR', jumlah: histArCount });

    // 16. BTB (tblBTBMain + tblBTBDetail)
    const btbMainRows = readTableSafe(reader, 'tblBTBMain');
    const btbDetailRows = readTableSafe(reader, 'tblBTBDetail');
    let btbCount = 0;
    for (const r of btbMainRows) {
      const noBtb = str(r.NoBTB, 30);
      const rawGudang = str(r.KodeGudang, 10);
      const rawSup = str(r.KodeSupplier, 15);
      if (!noBtb || !rawSup) continue;
      const kodeSupplier = supplierCodeMap.get(rawSup.toLowerCase());
      const kodeGudang = (rawGudang ? gudangCodeMap.get(rawGudang.toLowerCase()) : null) || defaultGudangKode;
      if (!kodeSupplier || !kodeGudang) continue;

      const existing = await db.btb.findUnique({ where: { noBtb } });
      if (existing) continue;

      const details = btbDetailRows.filter((d) => str(d.NoBTB, 30)?.toLowerCase() === noBtb.toLowerCase());
      const validDetails = [];
      for (let i = 0; i < details.length; i++) {
        const d = details[i];
        const rawItem = str(d.KodeItem, 25);
        if (!rawItem) continue;
        const itemInfo = itemCodeMap.get(rawItem.toLowerCase());
        if (!itemInfo) continue;
        validDetails.push({
          noUrut: Math.round(num(d.NoUrut, i + 1)),
          kodeItem: itemInfo.kode,
          keterangan: str(d.Keterangan),
          qty: num(d.JlhItem, 1),
          hargaSatuan: num(d.HargaSatuan),
          jumlah: num(d.TotalHarga, num(d.JlhItem, 1) * num(d.HargaSatuan)),
        });
      }

      await db.btb.create({
        data: {
          noBtb,
          tglBtb: dt(r.TglBTB),
          kodeGudang,
          kodeSupplier,
          noSjSupplier: str(r.NoSuratJalan, 50),
          keterangan: str(r.KetBTB),
          nilai: num(r.NilaiBTB),
          createdBy: str(r.UserCreated, 30) || user.username,
          details: { create: validDetails },
        },
      });
      btbCount++;
    }
    if (btbCount > 0) summary.push({ modul: 'Bukti Terima Barang (BTB)', tabelMdb: 'tblBTBMain', jumlah: btbCount });

    // 17. Rekalkulasi Stok Gudang dari tblKartuItem (hanya untuk item & gudang yang valid)
    const kartuRows = readTableSafe(reader, 'tblKartuItem');
    let kartuCount = 0;
    const stokAgg = new Map<string, { kodeItem: string; kodeGudang: string; qty: number; nilai: number }>();

    for (const r of kartuRows) {
      const rawItem = str(r.KodeItem, 25);
      const rawGudang = str(r.KodeGudang, 10);
      const noBukti = str(r.NoBukti, 30) || 'MIGRASI';
      if (!rawItem) continue;

      const itemInfo = itemCodeMap.get(rawItem.toLowerCase());
      if (!itemInfo) {
        // Lewati baris yatim (orphan) di tblKartuItem yang barangnya sudah dihapus dari tblItem
        continue;
      }
      const kodeItem = itemInfo.kode;
      const kodeGudang = (rawGudang ? gudangCodeMap.get(rawGudang.toLowerCase()) : null) || defaultGudangKode;
      if (!kodeGudang) continue;

      const qtyMasuk = num(r.QtyAwal) + num(r.QtyMasuk);
      const qtyKeluar = num(r.QtyKeluar);
      const nilaiMasuk = num(r.TotalHPPAwal) + num(r.TotalHPPMasuk);
      const nilaiKeluar = num(r.TotalHPPKeluar);

      const key = `${kodeItem}__${kodeGudang}`;
      const cur = stokAgg.get(key) || { kodeItem, kodeGudang, qty: 0, nilai: 0 };
      cur.qty += qtyMasuk - qtyKeluar;
      cur.nilai += nilaiMasuk - nilaiKeluar;
      stokAgg.set(key, cur);

      const exists = await db.kartuItem.findFirst({
        where: { kodeItem, kodeGudang, noBukti, qtyMasuk, qtyKeluar },
      });
      if (!exists) {
        await db.kartuItem.create({
          data: {
            kodeItem,
            kodeGudang,
            tgl: dt(r.TglBukti),
            jenis: num(r.QtyAwal) > 0 ? JenisMutasi.saldo_awal : qtyMasuk > 0 ? JenisMutasi.btb : JenisMutasi.surat_jalan,
            refId: Math.round(num(r.IDKartuItem, 0)),
            noBukti,
            keterangan: str(r.Keterangan),
            qtyMasuk,
            qtyKeluar,
            hpp: num(r.HPPMasuk, num(r.HPPAwal)),
            nilaiMasuk,
            nilaiKeluar,
          },
        });
        kartuCount++;
      }
    }

    for (const s of stokAgg.values()) {
      const hppRata = s.qty > 0 ? Math.max(0, s.nilai / s.qty) : 0;
      await db.stokItem.upsert({
        where: { kodeItem_kodeGudang: { kodeItem: s.kodeItem, kodeGudang: s.kodeGudang } },
        update: { qty: s.qty, nilai: Math.max(0, s.nilai), hppRata },
        create: { kodeItem: s.kodeItem, kodeGudang: s.kodeGudang, qty: s.qty, nilai: Math.max(0, s.nilai), hppRata },
      });
    }
    if (kartuCount > 0) summary.push({ modul: 'Kartu Stok & Saldo Gudang', tabelMdb: 'tblKartuItem', jumlah: kartuCount });

    // 18. Nomor Seri Faktur Pajak (tblNoFP)
    const noFpRows = readTableSafe(reader, 'tblNoFP');
    let noFpCount = 0;
    for (const r of noFpRows) {
      const rawAwal = (str(r.NoFPAwal) || '').replace(/\D/g, '');
      const rawAkhir = (str(r.NoFPAkhir) || '').replace(/\D/g, '');
      if (!rawAwal || !rawAkhir) continue;
      const noAwal = BigInt(rawAwal);
      const noAkhir = BigInt(rawAkhir);
      const tglSurat = r.TglSurat ? dt(r.TglSurat) : new Date();
      const tahun = r.TglFPAwal ? dt(r.TglFPAwal).getFullYear() : tglSurat.getFullYear();

      const exists = await db.nomorSeriFp.findFirst({ where: { noAwal, noAkhir } });
      if (!exists) {
        await db.nomorSeriFp.create({
          data: {
            noSurat: str(r.NoSuratFP, 60) || str(r.NoSurat, 60),
            tglSurat,
            tahun,
            noAwal,
            noAkhir,
          },
        });
        noFpCount++;
      }
    }
    if (noFpCount > 0) summary.push({ modul: 'Nomor Seri Faktur Pajak (NSFP)', tabelMdb: 'tblNoFP', jumlah: noFpCount });

    revalidatePath('/', 'layout');
    return { success: true, summary };
  } catch (err: unknown) {
    return {
      success: false,
      error: `Gagal mengonversi data Access: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function importUploadedMdbAction(formData: FormData): Promise<ImportResult> {
  const file = formData.get('mdbFile') as File | null;
  const clearExisting = formData.get('clearExisting') !== 'false';
  if (!file || file.size === 0) {
    return { success: false, error: 'Silakan pilih file database Access (.mdb / .accdb) terlebih dahulu.' };
  }
  const arrayBuf = await file.arrayBuffer();
  return processMdbBuffer(Buffer.from(arrayBuf), clearExisting);
}

export async function importLocalPathMdbAction(filePath: string, clearExisting = true): Promise<ImportResult> {
  if (!filePath || !fs.existsSync(filePath)) {
    return { success: false, error: `File tidak ditemukan di lokasi: ${filePath}` };
  }
  const buf = fs.readFileSync(filePath);
  return processMdbBuffer(buf, clearExisting);
}
