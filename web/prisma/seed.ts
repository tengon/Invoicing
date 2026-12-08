import { PrismaClient, JenisTask } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding initial data...');

  // 1. Password hash untuk user default
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('invoicing', salt);

  const admin = await prisma.user.upsert({
    where: { username: 'Admin' },
    update: {},
    create: {
      username: 'Admin',
      nama: 'Administrator',
      passwordHash: passwordHash,
      isAdmin: true,
      aktif: true,
    },
  });

  // 2. Daftar Tasks / Modul
  const tasks = [
    // Setup / Master
    { kode: 'MNU_PERUSAHAAN', nama: 'Setup Perusahaan', grup: 'Master', urutan: 1 },
    { kode: 'MNU_PREFERENSI', nama: 'Setup Preferensi', grup: 'Master', urutan: 2 },
    { kode: 'MNU_FORMAT_BUKTI', nama: 'Format Nomor Bukti', grup: 'Master', urutan: 3 },
    { kode: 'MNU_PELANGGAN', nama: 'Data Pelanggan', grup: 'Master', urutan: 4 },
    { kode: 'MNU_SUPPLIER', nama: 'Data Supplier', grup: 'Master', urutan: 5 },
    { kode: 'MNU_BARANG', nama: 'Data Barang / Jasa', grup: 'Master', urutan: 6 },
    { kode: 'MNU_GROUP_BARANG', nama: 'Group & Subgroup Barang', grup: 'Master', urutan: 7 },
    { kode: 'MNU_GUDANG', nama: 'Data Gudang', grup: 'Master', urutan: 8 },
    { kode: 'MNU_SALESMAN', nama: 'Data Salesman', grup: 'Master', urutan: 9 },
    { kode: 'MNU_PROYEK', nama: 'Data Proyek', grup: 'Master', urutan: 10 },
    { kode: 'MNU_TOP', nama: 'Term of Payment', grup: 'Master', urutan: 11 },
    { kode: 'MNU_MATA_UANG', nama: 'Mata Uang & Kurs Pajak', grup: 'Master', urutan: 12 },
    { kode: 'MNU_NSFP', nama: 'Nomor Seri Faktur Pajak', grup: 'Master', urutan: 13 },
    { kode: 'MNU_PERKIRAAN', nama: 'Bagan Akun (Chart of Accounts)', grup: 'Master', urutan: 14 },
    { kode: 'MNU_TANDA_TANGAN', nama: 'Setup Penandatangan', grup: 'Master', urutan: 15 },
    { kode: 'MNU_JENIS_POTONGAN', nama: 'Jenis Potongan', grup: 'Master', urutan: 16 },

    // Penjualan
    { kode: 'TRX_SO', nama: 'Sales Order (SO)', grup: 'Penjualan', urutan: 20 },
    { kode: 'TRX_SJ', nama: 'Surat Jalan (SJ)', grup: 'Penjualan', urutan: 21 },
    { kode: 'TRX_INVOICE', nama: 'Invoice Penjualan', grup: 'Penjualan', urutan: 22 },
    { kode: 'TRX_KWITANSI', nama: 'Kwitansi', grup: 'Penjualan', urutan: 23 },
    { kode: 'TRX_FAKTUR_PAJAK', nama: 'Faktur Pajak Keluaran', grup: 'Penjualan', urutan: 24 },
    { kode: 'TRX_RETUR_JUAL', nama: 'Retur Penjualan', grup: 'Penjualan', urutan: 25 },
    { kode: 'TRX_NOTA_KREDIT', nama: 'Nota Kredit', grup: 'Penjualan', urutan: 26 },

    // Piutang
    { kode: 'TRX_BAYAR_PIUTANG', nama: 'Penerimaan Pembayaran Piutang', grup: 'Piutang', urutan: 30 },
    { kode: 'RPT_KARTU_PIUTANG', nama: 'Kartu Piutang Pelanggan', grup: 'Piutang', urutan: 31, jenis: JenisTask.report },
    { kode: 'RPT_AGING_AR', nama: 'Laporan Aging Piutang', grup: 'Piutang', urutan: 32, jenis: JenisTask.report },

    // Pembelian & Hutang
    { kode: 'TRX_PO', nama: 'Purchase Order (PO)', grup: 'Pembelian', urutan: 40 },
    { kode: 'TRX_BTB', nama: 'Bukti Terima Barang (BTB)', grup: 'Pembelian', urutan: 41 },
    { kode: 'TRX_INVOICE_BELI', nama: 'Invoice Pembelian', grup: 'Pembelian', urutan: 42 },
    { kode: 'TRX_BAYAR_HUTANG', nama: 'Pembayaran Hutang Supplier', grup: 'Pembelian', urutan: 43 },
    { kode: 'TRX_RETUR_BELI', nama: 'Retur Pembelian', grup: 'Pembelian', urutan: 44 },
    { kode: 'TRX_NOTA_DEBET', nama: 'Nota Debet', grup: 'Pembelian', urutan: 45 },
    { kode: 'RPT_KARTU_HUTANG', nama: 'Kartu Hutang Supplier', grup: 'Pembelian', urutan: 46, jenis: JenisTask.report },

    // Inventori
    { kode: 'TRX_SALDO_AWAL_STOK', nama: 'Saldo Awal Stok', grup: 'Inventori', urutan: 50 },
    { kode: 'TRX_PENYESUAIAN_STOK', nama: 'Penyesuaian Stok (Stock Adjustment)', grup: 'Inventori', urutan: 51 },
    { kode: 'TRX_TRANSFER_STOK', nama: 'Transfer Antar Gudang', grup: 'Inventori', urutan: 52 },
    { kode: 'RPT_KARTU_STOK', nama: 'Kartu Stok & Mutasi', grup: 'Inventori', urutan: 53, jenis: JenisTask.report },

    // Pajak
    { kode: 'PAJAK_FAKTUR_MASUKAN', nama: 'Faktur Pajak Masukan', grup: 'Pajak', urutan: 60 },
    { kode: 'PAJAK_SPT_1111', nama: 'SPT Masa PPN 1111', grup: 'Pajak', urutan: 61 },
    { kode: 'PAJAK_SSP', nama: 'Surat Setoran Pajak (SSP)', grup: 'Pajak', urutan: 62 },
    { kode: 'PAJAK_EFAKTUR_EXPORT', nama: 'Ekspor Data e-Faktur', grup: 'Pajak', urutan: 63 },

    // Laporan & Sistem
    { kode: 'RPT_PENJUALAN', nama: 'Laporan Analisis Penjualan', grup: 'Laporan', urutan: 70, jenis: JenisTask.report },
    { kode: 'SYS_USER', nama: 'Pengaturan User & Hak Akses', grup: 'Sistem', urutan: 80 },
    { kode: 'SYS_TUTUP_TAHUN', nama: 'Tutup Tahun / Kunci Periode', grup: 'Sistem', urutan: 81 },
  ];

  for (const t of tasks) {
    await prisma.task.upsert({
      where: { kode: t.kode },
      update: { nama: t.nama, grup: t.grup, urutan: t.urutan, jenis: t.jenis ?? JenisTask.form },
      create: {
        kode: t.kode,
        nama: t.nama,
        grup: t.grup,
        urutan: t.urutan,
        jenis: t.jenis ?? JenisTask.form,
      },
    });

    // Beri hak akses penuh ke Admin
    await prisma.userPermission.upsert({
      where: {
        userId_taskKode: {
          userId: admin.id,
          taskKode: t.kode,
        },
      },
      update: {
        canOpen: true,
        canInsert: true,
        canUpdate: true,
        canDelete: true,
      },
      create: {
        userId: admin.id,
        taskKode: t.kode,
        canOpen: true,
        canInsert: true,
        canUpdate: true,
        canDelete: true,
      },
    });
  }

  // 3. Perusahaan Default
  await prisma.perusahaan.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      namaPerusahaan: 'PT Berkah Abadi Bersama',
      alamat: 'Jl. Raya Perkantoran No. 88',
      kota: 'Jakarta',
      kodePos: '12340',
      noTelp: '021-70773473',
      email: 'info@perusahaan.co.id',
      namaPkp: 'PT Berkah Abadi Bersama',
      alamatPkp: 'Jl. Raya Perkantoran No. 88 Jakarta',
      npwp: '01.234.567.8-012.000',
      nitku: '0123456780120000000000',
      nppkp: '01.234.567.8-012.000',
      tglPengukuhan: new Date('2020-01-01'),
      kpp: 'KPP Pratama Tebet',
      jenisUsaha: 'Perdagangan Umum & Jasa',
    },
  });

  // 4. Preferensi Default
  await prisma.preferensi.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      tarifPpn: 12,
      pakaiDppNilaiLain: true,
      tarifPph22: 0,
      desimalKuantum: 2,
      desimalHargaSatuan: 2,
      desimalJumlah: 2,
      validasiStokMinus: true,
      agingBatas: [30, 60, 90, 120],
      ketBayarInvoicePpn: 'Pembayaran mohon ditransfer ke Rek. BCA 123-456-7890 a/n PT Berkah Abadi Bersama',
      ketBayarInvoiceNonPpn: 'Pembayaran mohon ditransfer ke Rek. BCA 123-456-7890 a/n PT Berkah Abadi Bersama',
      footerKwitansiPpn: 'Pembayaran dengan Cek/Giro dianggap sah setelah dana efektif cair di rekening kami.',
      footerKwitansiNonPpn: 'Pembayaran dengan Cek/Giro dianggap sah setelah dana efektif cair di rekening kami.',
      judulInvoice: 'INVOICE',
      judulInvoiceNonPpn: 'INVOICE',
      judulSuratJalan: 'SURAT JALAN',
      judulKwitansi: 'KWITANSI',
    },
  });

  // 5. Format Nomor Bukti
  const formats = [
    { jenisDok: 'SO', nama: 'Sales Order', pola: 'SO/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'SJ', nama: 'Surat Jalan', pola: 'SJ/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'INV', nama: 'Invoice Penjualan', pola: 'INV/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'KWT', nama: 'Kwitansi', pola: 'KWT/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'RJ', nama: 'Retur Penjualan', pola: 'RJ/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'NK', nama: 'Nota Kredit', pola: 'NK/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'BAP', nama: 'Bayar Piutang', pola: 'BAP/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'PO', nama: 'Purchase Order', pola: 'PO/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'BTB', nama: 'Bukti Terima Barang', pola: 'BTB/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'INVB', nama: 'Invoice Beli', pola: 'INVB/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'BAH', nama: 'Bayar Hutang', pola: 'BAH/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'RB', nama: 'Retur Beli', pola: 'RB/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'ND', nama: 'Nota Debet', pola: 'ND/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'STOK_ADJ', nama: 'Penyesuaian Stok', pola: 'ADJ/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
    { jenisDok: 'STOK_TRF', nama: 'Transfer Gudang', pola: 'TRF/{YYYY}/{MM}/{NNNN}', reset: 'bulanan' },
  ];

  for (const f of formats) {
    await prisma.formatNoBukti.upsert({
      where: { jenisDok: f.jenisDok },
      update: { nama: f.nama, pola: f.pola, reset: f.reset },
      create: f,
    });
  }

  // 6. Mata Uang
  await prisma.mataUang.upsert({
    where: { kode: 'IDR' },
    update: {},
    create: { kode: 'IDR', nama: 'Rupiah Indonesia', simbol: 'Rp', isDefault: true },
  });
  await prisma.mataUang.upsert({
    where: { kode: 'USD' },
    update: {},
    create: { kode: 'USD', nama: 'US Dollar', simbol: '$', isDefault: false },
  });

  // 7. Kode Transaksi Faktur Pajak
  const kodeTrans = [
    { kode: '01', nama: 'Kepada Pihak yang Bukan Pemungut PPN' },
    { kode: '02', nama: 'Kepada Pemungut Bendaharawan Pemerintah' },
    { kode: '03', nama: 'Kepada Pemungut BUMN' },
    { kode: '04', nama: 'DPP Nilai Lain (Dasar Pengenaan Pajak Khusus)' },
    { kode: '05', nama: 'Besaran Tertentu' },
    { kode: '06', nama: 'Penyerahan Lainnya (Turis Asing dll)' },
    { kode: '07', nama: 'Penyerahan yang PPN-nya Tidak Dipungut (Kawasan Bebas)' },
    { kode: '08', nama: 'Penyerahan yang PPN-nya Dibebaskan' },
    { kode: '09', nama: 'Penyerahan Aktiva Pasal 16D' },
  ];
  for (const kt of kodeTrans) {
    await prisma.kodeTransaksiFp.upsert({
      where: { kode: kt.kode },
      update: { nama: kt.nama },
      create: kt,
    });
  }

  // 8. Jenis Pajak & Setoran (PPN)
  await prisma.jenisPajak.upsert({
    where: { kode: '411211' },
    update: { nama: 'PPN Dalam Negeri' },
    create: { kode: '411211', nama: 'PPN Dalam Negeri' },
  });
  const setoranPPN = [
    { kodeJenisPajak: '411211', kode: '100', nama: 'Masa PPN Dalam Negeri' },
    { kodeJenisPajak: '411211', kode: '101', nama: 'PPN BMN / BUMN' },
    { kodeJenisPajak: '411211', kode: '900', nama: 'Pemungut Bendaharawan PPN' },
  ];
  for (const js of setoranPPN) {
    await prisma.jenisSetoran.upsert({
      where: {
        kodeJenisPajak_kode: {
          kodeJenisPajak: js.kodeJenisPajak,
          kode: js.kode,
        },
      },
      update: { nama: js.nama },
      create: js,
    });
  }

  // 9. Gudang Utama
  await prisma.gudang.upsert({
    where: { kode: 'G01' },
    update: {},
    create: {
      kode: 'G01',
      nama: 'Gudang Utama',
      lokasi: 'Kantor Pusat',
      isDefault: true,
    },
  });

  // 10. Term of Payment
  const tops = [
    { kode: 'COD', nama: 'Cash On Delivery', jumlahHari: 0 },
    { kode: 'NET14', nama: '14 Hari', jumlahHari: 14 },
    { kode: 'NET30', nama: '30 Hari', jumlahHari: 30 },
    { kode: 'NET60', nama: '60 Hari', jumlahHari: 60 },
  ];
  for (const tp of tops) {
    await prisma.top.upsert({
      where: { kode: tp.kode },
      update: { nama: tp.nama, jumlahHari: tp.jumlahHari },
      create: tp,
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
