# Buku Panduan Pengguna (User Manual)
## Invoicing System and Marketing

> **Sistem Penagihan, Piutang, Pembelian, Inventori & Perpajakan PPN Indonesia**
> Mendukung **Versi Desktop (Windows Offline + PostgreSQL Embedded)** maupun **Versi Web (Docker / Server Lokal)**.

---

## Daftar Isi

1. [Pengenalan & Arsitektur Sistem](#1-pengenalan--arsitektur-sistem)
2. [Instalasi & Menjalankan Aplikasi](#2-instalasi--menjalankan-aplikasi)
3. [Login & Navigasi Dashboard](#3-login--navigasi-dashboard)
4. [Pengaturan Awal (Wajib Sebelum Transaksi)](#4-pengaturan-awal-wajib-sebelum-transaksi)
5. [Data Master](#5-data-master)
6. [Modul Penjualan & Cetak Dokumen](#6-modul-penjualan--cetak-dokumen)
7. [Modul Piutang](#7-modul-piutang)
8. [Modul Pembelian & Hutang](#8-modul-pembelian--hutang)
9. [Modul Inventori & Gudang](#9-modul-inventori--gudang)
10. [Modul Perpajakan PPN & e-Faktur](#10-modul-perpajakan-ppn--e-faktur)
11. [Modul Sistem, Hak Akses & Impor Access (.MDB)](#11-modul-sistem-hak-akses--impor-access-mdb)
12. [Backup, Pemulihan Data & Troubleshooting](#12-backup-pemulihan-data--troubleshooting)

---

## 1. Pengenalan & Arsitektur Sistem

**Invoicing System and Marketing** adalah aplikasi operasional perusahaan yang terintegrasi untuk mengelola siklus penjualan, penagihan, piutang, pembelian, hutang, stok gudang, serta kepatuhan pajak PPN (termasuk dukungan tarif PPN 12%, DPP Nilai Lain, SPT Masa PPN 1111, SSP, dan ekspor e-Faktur).

```mermaid
flowchart LR
    A["Data Master<br/>(Pelanggan, Supplier, Barang, Gudang, NSFP)"] --> B["Penjualan & Piutang<br/>(SO → SJ → Invoice → Kwitansi → Bayar)"]
    A --> C["Pembelian & Hutang<br/>(PO → BTB → Invoice Beli → Bayar)"]
    B --> D["Inventori<br/>(Stok Keluar & Kartu Stok)"]
    C --> D
    B --> E["Perpajakan PPN<br/>(FP Keluaran, SPT 1111, SSP, e-Faktur)"]
    C --> E
```

### Perbandingan Mode Pemakaian

| Aspek | Versi Desktop (Windows) | Versi Web (Docker / Server) |
|---|---|---|
| **Database** | PostgreSQL 17 **embedded** (otomatis terinstal & berjalan lokal) | PostgreSQL 17 via Docker Compose / server terpisah |
| **Koneksi Internet** | 100% Offline | Jaringan lokal (LAN) / Server |
| **Akses Pengguna** | Single-user di PC yang terinstal | Multi-user melalui browser |
| **Lokasi Data** | `%APPDATA%\Invoicing System and Marketing\pgdata\` | Volume Docker `pgdata` |

---

## 2. Instalasi & Menjalankan Aplikasi

### 2.1 Versi Desktop (Windows)

1. Jalankan file installer (`.exe`) dan ikuti langkah instalasi hingga selesai.
2. Buka aplikasi melalui shortcut **Invoicing System and Marketing** di Desktop atau Start Menu.
3. Pada **pembukaan pertama kali**, aplikasi secara otomatis:
   - Menginisialisasi database PostgreSQL 17 lokal pada port `54329` (`127.0.0.1`).
   - Membuat database `ias`, struktur tabel, dan data awal (user default, format penomoran, mata uang, TOP, gudang utama, referensi pajak).
   - Menjalankan server aplikasi lokal lalu membuka layar login.
4. Saat jendela utama ditutup, server aplikasi dan database akan berhenti secara otomatis dengan aman.

> **Catatan:** Jangan mematikan paksa komputer saat transaksi sedang disimpan agar file database di `%APPDATA%\Invoicing System and Marketing\pgdata\` tetap sehat.

### 2.2 Versi Web (Docker / Development)

1. Pastikan **Docker Desktop** sudah aktif, lalu jalankan database PostgreSQL:
   ```powershell
   cd web
   docker compose up -d db
   ```
2. Pastikan file `web/.env` tersedia:
   ```env
   DATABASE_URL="postgresql://ias:ias2026@localhost:5432/ias?schema=public"
   JWT_SECRET="invoicing_super_secret_jwt_key_2026_production"
   ```
3. Inisialisasi skema & data awal (cukup sekali):
   ```powershell
   npx prisma db push
   npm run db:seed
   ```
4. Jalankan server aplikasi:
   ```powershell
   npm run dev
   ```
   Akses aplikasi di browser melalui `http://localhost:3000`.

---

## 3. Login & Navigasi Dashboard

### 3.1 Masuk ke Aplikasi (Login)

Pada layar login, masukkan akun default hasil inisialisasi awal:

| Field | Nilai Default |
|---|---|
| **Username** | `admin` |
| **Password** | `admin` |

> **Penting:** Segera ubah password akun `admin` atau buat akun pengguna baru melalui menu **Sistem → User & Hak Akses** setelah berhasil masuk.

### 3.2 Tampilan Dashboard Operasional

![Ilustrasi Dashboard Operasional Invoicing System and Marketing](images/01-dashboard-overview.jpg)

Setelah login, Anda akan melihat **Dashboard Operasional** yang terdiri dari:

1. **Sidebar Kiri (8 Grup Menu)**:
   - **Utama**: Dashboard
   - **Penjualan**: Sales Order, Surat Jalan, Invoice Penjualan, Kwitansi, Cek History Harga, Faktur Pajak, Retur Penjualan, Nota Kredit
   - **Piutang**: Pembayaran Piutang, Kartu Piutang, Aging Piutang
   - **Pembelian & Hutang**: Purchase Order, Bukti Terima (BTB), Invoice Pembelian, Pembayaran Hutang, Kartu Hutang
   - **Inventori**: Posisi Stok & Valuasi, Kartu Stok, Penyesuaian Stok, Transfer Gudang
   - **Perpajakan PPN**: SPT Masa 1111, Surat Setoran (SSP), Faktur Masukan, Ekspor e-Faktur
   - **Data Master**: Pelanggan, Supplier, Barang & Jasa, Gudang, Nomor Seri FP
   - **Sistem**: Perusahaan, Preferensi, Format No Bukti, User & Hak Akses, Impor Database Access
2. **Tombol Aksi Cepat (Kanan Atas)**: Pintasan langsung untuk **Buat Invoice** dan **Buat Surat Jalan**.
3. **4 Kartu Ringkasan (KPI)**:
   - **Total Piutang Berjalan** & jumlah tagihan belum lunas.
   - **Faktur Penjualan** (total invoice diterbitkan).
   - **Faktur Pajak Keluaran** (siap ekspor ke e-Faktur).
   - **Master Data Aktif** (jumlah Pelanggan / Barang terdaftar).
4. **Tabel Aktivitas Terbaru**: Daftar 5 **Invoice Terbaru** (dengan status `Lunas` / `Belum Lunas`) dan 5 **Surat Jalan Pengiriman** terbaru (dengan status `Sudah Ditagih` / `Siap Ditagih`).

---

## 4. Pengaturan Awal (Wajib Sebelum Transaksi)

Sebelum mencatat transaksi pertama, lengkapi konfigurasi dasar berikut secara berurutan:

```mermaid
flowchart LR
    S1["1. Setup Perusahaan<br/>(Nama, Alamat, NPWP, NITKU)"] --> S2["2. Preferensi Sistem<br/>(PPN 12%, DPP Nilai Lain, Aging)"]
    S2 --> S3["3. Format No. Bukti<br/>(Pola Penomoran Dokumen)"]
    S3 --> S4["4. Master Dasar<br/>(Gudang, Barang, Pelanggan, NSFP)"]
```

1. **Sistem → Perusahaan (`/sistem/perusahaan`)**
   - Isi identitas resmi perusahaan: Nama Perusahaan, Alamat, Kota, No. Telp, Email, Logo.
   - Isi identitas perpajakan (PKP): Nama PKP, Alamat PKP, NPWP, NITKU, NPPKP, Tanggal Pengukuhan, KPP, dan Jenis Usaha. Data ini otomatis tampil pada cetakan Invoice, Surat Jalan, Kwitansi, dan file ekspor e-Faktur.
2. **Sistem → Preferensi (`/sistem/preferensi`)**
   - Atur **Tarif PPN** (default `12%`), opsi **Pakai DPP Nilai Lain** (11/12 sesuai ketentuan PPN terbaru), serta **Tarif PPh 22** jika berlaku.
   - Atur jumlah desimal untuk Kuantum, Harga Satuan, dan Jumlah.
   - Aktifkan/nonaktifkan **Validasi Stok Minus**.
   - Atur batas hari **Aging Piutang** (default `30, 60, 90, 120` hari).
   - Sesuaikan teks keterangan pembayaran (rekening bank) pada Invoice PPN/Non-PPN dan footer Kwitansi.
3. **Sistem → Format No Bukti (`/sistem/format-bukti`)**
   - Atur pola penomoran otomatis untuk setiap jenis dokumen (SO, SJ, INV, KWT, RJ, NK, BAP, PO, BTB, INVB, BAH, RB, ND, ADJ, TRF).
   - Contoh pola: `INV/{YYYY}/{MM}/{NNNN}` dengan opsi reset **Bulanan**, **Tahunan**, atau **Tidak Reset**.

---

## 5. Data Master

Kelola seluruh referensi usaha melalui grup menu **Data Master**:

| Menu | Route | Fungsi Utama |
|---|---|---|
| **Pelanggan** | `/master/pelanggan` | Mencatat data pelanggan, alamat kirim, identitas pajak (NPWP, NITKU, No. KTP, Kode Transaksi FP default `01`), Term of Payment (TOP), limit piutang, tingkat harga (1–5), dan diskon standar. |
| **Supplier** | `/master/supplier` | Mencatat pemasok barang/jasa, status PKP, NPWP/NITKU, dan TOP pembelian. |
| **Barang & Jasa** | `/master/barang` | Mencatat kode barang, nama, satuan, 5 tingkat harga jual, klasifikasi Group/Subgroup, flag Inventori vs Jasa, serta Kode Barang Pajak. |
| **Gudang** | `/master/gudang` | Mengelola daftar gudang penyimpanan (default: `G01 - Gudang Utama`), lokasi, dan PIC. |
| **Nomor Seri FP** | `/master/nsfp` | Mencatat rentang Nomor Seri Faktur Pajak (NSFP) resmi dari DJP (nomor awal–akhir & nomor terakhir terpakai) agar penomoran Faktur Pajak berjalan otomatis. |

---

## 6. Modul Penjualan & Cetak Dokumen

![Diagram Alur Penjualan dan Piutang](images/02-alur-penjualan.jpg)

Siklus penjualan dirancang berantai agar data dapat ditarik antar dokumen tanpa input ulang:

### 6.1 Sales Order (`/penjualan/sales-order`)
1. Klik **Buat Sales Order**, pilih Pelanggan, tanggal SO, No. PO Pelanggan, TOP, dan mata uang.
2. Tambahkan daftar barang/jasa beserta kuantitas, harga satuan, dan diskon.
3. Tentukan perlakuan pajak (**PPN** / **Include PPN** / **Non-PPN**), lalu simpan.
4. Dari halaman detail SO, Anda dapat mencetak dokumen **Sales Order** (`/print/sales-order/[id]`).

### 6.2 Surat Jalan (`/penjualan/surat-jalan`)
1. Pilih menu **Surat Jalan → Buat Surat Jalan**.
2. Pilih **Gudang Asal**, Pelanggan, dan (opsional) tarik item dari **Sales Order** yang belum terkirim penuh.
3. Isi detail pengiriman (alamat kirim, cara kirim, nomor kendaraan), lalu simpan.
4. **Dampak otomatis**: Stok barang di gudang terpilih akan berkurang dan tercatat di **Kartu Stok**, serta kuantitas terkirim pada SO ikut diperbarui.
5. Cetak **Surat Jalan** dari halaman detail (`/print/surat-jalan/[id]`).

### 6.3 Invoice Penjualan (`/penjualan/invoice`)
1. Pilih menu **Invoice Penjualan → Buat Invoice**.
2. Pilih Pelanggan dan tarik referensi dari **Surat Jalan** (atau buat langsung untuk jasa/penjualan langsung).
3. Sistem otomatis menghitung **Subtotal**, **Diskon**, **Uang Muka**, **DPP**, **DPP Nilai Lain**, **PPN**, **PPh 22**, **Ongkos Kirim**, **Materai**, dan **Grand Total**, serta tanggal jatuh tempo berdasarkan TOP.
4. Setelah disimpan, piutang pelanggan otomatis tercatat di **Kartu Piutang**.
5. Klik tombol **Cetak** pada halaman detail Invoice (`/print/invoice/[id]`) untuk mencetak atau menyimpan sebagai PDF.

### 6.4 Kwitansi, History Harga, Retur & Nota Kredit
- **Kwitansi (`/penjualan/kwitansi`)**: Menerbitkan bukti penerimaan uang dengan nominal **terbilang** otomatis, dapat dikaitkan ke Invoice, dan dicetak melalui `/print/kwitansi/[id]`.
- **Cek History Harga (`/penjualan/history-harga`)**: Menelusuri riwayat harga jual suatu barang ke pelanggan tertentu untuk menjaga konsistensi penawaran.
- **Faktur Pajak (`/penjualan/faktur-pajak`)**: Menerbitkan Faktur Pajak Keluaran dari Invoice dengan kode transaksi (01–09), nomor seri dari master NSFP, serta mendukung **Faktur Pajak Pengganti** dan pembatalan.
- **Retur Penjualan (`/penjualan/retur`)**: Mencatat pengembalian barang dari pelanggan; otomatis mengembalikan stok ke gudang dan mengurangi saldo piutang.
- **Nota Kredit (`/penjualan/nota-kredit`)**: Mencatat pengurangan tagihan (misal potongan harga atau klaim) tanpa pergerakan barang fisik.

---

## 7. Modul Piutang

1. **Pembayaran Piutang (`/piutang/pembayaran`)**
   - Klik **Buat Pembayaran**, pilih Pelanggan, tanggal bayar, metode/akun kas-bank, dan pilih satu atau beberapa Invoice yang dibayar.
   - Mendukung **pembayaran parsial (cicilan)**, **potongan/biaya administrasi**, serta pelunasan penuh.
   - Status Invoice otomatis berubah menjadi **Lunas** apabila total bayar + potongan + retur + nota kredit telah memenuhi nilai Invoice.
2. **Kartu Piutang (`/piutang/kartu`)**
   - Menampilkan mutasi lengkap (Saldo Awal, Invoice, Pembayaran, Potongan, Retur, Nota Kredit) beserta saldo akhir per pelanggan.
3. **Aging Piutang (`/piutang/aging`)**
   - Menganalisis umur piutang berdasarkan kelompok jatuh tempo (misalnya Belum Jatuh Tempo, 1–30 hari, 31–60 hari, 61–90 hari, >90 hari) sesuai pengaturan di **Preferensi**.

---

## 8. Modul Pembelian & Hutang

![Diagram Alur Pembelian, Hutang, dan Inventori](images/03-alur-pembelian-inventori.jpg)

Siklus pengadaan barang dan kewajiban ke supplier dikelola pada grup menu **Pembelian & Hutang**:

1. **Purchase Order (`/pembelian/po`)**: Membuat pesanan pembelian resmi kepada Supplier lengkap dengan rincian barang, harga beli, dan estimasi kedatangan.
2. **Bukti Terima Barang / BTB (`/pembelian/btb`)**: Mencatat fisik barang yang diterima ke **Gudang** tujuan (dapat ditarik dari PO). **Stok gudang otomatis bertambah** dan tercatat di Kartu Stok.
3. **Invoice Pembelian (`/pembelian/invoice-beli`)**: Mencatat faktur tagihan dari Supplier (tarik dari BTB atau input langsung) beserta PPN Masukan dan tanggal jatuh tempo. Saldo hutang otomatis bertambah.
4. **Pembayaran Hutang (`/pembelian/pembayaran`)**: Mencatat pelunasan atau cicilan hutang kepada Supplier untuk satu atau beberapa Invoice Pembelian.
5. **Kartu Hutang (`/pembelian/kartu`)**: Memantau riwayat mutasi dan sisa saldo hutang per Supplier.

---

## 9. Modul Inventori & Gudang

Menu **Inventori** memastikan kuantitas dan nilai persediaan selalu akurat secara real-time:

- **Posisi Stok & Valuasi (`/inventori`)**: Ringkasan saldo stok terkini per barang dan per gudang beserta nilai persediaannya.
- **Kartu Stok (`/inventori/kartu-stok`)**: Riwayat detail setiap pergerakan masuk/keluar barang (`saldo_awal`, `btb`, `retur_beli`, `surat_jalan`, `retur_jual`, `penyesuaian`, `transfer_keluar`, `transfer_masuk`).
- **Penyesuaian Stok (`/inventori/penyesuaian`)**: Digunakan untuk koreksi stok hasil *stock opname* (barang rusak, hilang, atau selisih hitung).
- **Transfer Gudang (`/inventori/transfer`)**: Memindahkan stok barang dari satu gudang ke gudang lainnya tanpa mengubah total persediaan perusahaan.

---

## 10. Modul Perpajakan PPN & e-Faktur

![Diagram Alur Perpajakan PPN dan e-Faktur](images/04-modul-perpajakan.jpg)

Dirancang khusus mengikuti alur pelaporan PPN di Indonesia:

1. **Faktur Pajak Keluaran (`/penjualan/faktur-pajak`)**: Diterbitkan dari transaksi penjualan PPN dengan nomor seri dari **Master NSFP**.
2. **Faktur Pajak Masukan (`/pajak/faktur-masukan`)**: Mencatat Faktur Pajak dari pembelian/supplier untuk dikreditkan pada masa pajak terkait.
3. **SPT Masa PPN 1111 (`/pajak/spt-1111`)**: Merekapitulasi total **PPN Keluaran** vs **PPN Masukan** pada suatu Masa Pajak (Bulan/Tahun) untuk mengetahui status **Kurang Bayar** atau **Lebih Bayar**.
4. **Surat Setoran Pajak / SSP (`/pajak/ssp`)**: Mencatat bukti setor pajak (Kode Akun Pajak `411211` dan Kode Jenis Setoran `100` / `101` / `900`) beserta NTPN.
5. **Ekspor e-Faktur (`/pajak/efaktur`)**: Menghasilkan file ekspor siap impor ke aplikasi e-Faktur / sistem pelaporan DJP sesuai periode yang dipilih.

---

## 11. Modul Sistem, Hak Akses & Impor Access (.MDB)

### 11.1 User & Hak Akses (`/sistem/user`)
- Tambah, ubah, atau nonaktifkan akun pengguna.
- Atur peran **Administrator** (akses penuh) atau pengguna biasa dengan izin granular per modul: **Buka (`Open`)**, **Tambah (`Insert`)**, **Ubah (`Update`)**, dan **Hapus (`Delete`)**.

### 11.2 Impor Database Access (`/sistem/impor-mdb`)
Fitur migrasi khusus bagi perusahaan yang sebelumnya menggunakan sistem invoicing lama berbasis **Microsoft Access (`.mdb` / `.accdb`)**:
1. Buka menu **Sistem → Impor Database Access**.
2. Pilih file `.mdb` yang terdeteksi otomatis atau unggah file database Access Anda.
3. Lakukan pratinjau/pemetaan lalu jalankan konversi untuk memindahkan data master dan transaksi ke database PostgreSQL lokal.

---

## 12. Backup, Pemulihan Data & Troubleshooting

### 12.1 Backup Data (Versi Desktop)
1. **Tutup aplikasi** Invoicing System and Marketing sepenuhnya (pastikan tidak ada proses yang masih berjalan).
2. Buka File Explorer dan ketik alamat berikut di address bar:
   ```text
   %APPDATA%\Invoicing System and Marketing\
   ```
3. Salin seluruh isi folder tersebut (terutama folder `pgdata\` dan file `config.json`) ke media penyimpanan cadangan (hard disk eksternal / cloud).
4. Untuk **Restore**, tutup aplikasi lalu salin kembali folder cadangan ke lokasi yang sama.

> **Info:** Melakukan *uninstall* aplikasi desktop **tidak menghapus** folder data di `%APPDATA%`, sehingga data Anda tetap aman saat upgrade versi.

### 12.2 Troubleshooting Umum

| Kendala | Penyebab Umum | Solusi |
|---|---|---|
| **Tidak bisa login setelah instalasi baru** | Username/password tidak sesuai atau Caps Lock aktif (username bersifat *case-sensitive*). | Pastikan memasukkan Username **`admin`** dan Password **`admin`** (huruf kecil semua). |
| **Aplikasi desktop gagal start / database error** | Port `54329` terpakai atau folder `pgdata` corrupt. | Cek file log di `%APPDATA%\Invoicing System and Marketing\app.log` untuk melihat pesan error detail. |
| **Error `DATABASE_URL not found` (Mode Web)** | File `web/.env` belum dibuat atau server belum direstart. | Buat file `web/.env` berisi `DATABASE_URL` & `JWT_SECRET`, lalu restart `npm run dev`. |
| **Gagal cetak / pop-up tidak muncul** | Pemblokir pop-up aktif di browser (Mode Web). | Izinkan pop-up untuk `localhost` di pengaturan browser Anda. |
| **Stok tidak bisa keluar saat buat Surat Jalan** | Opsi **Validasi Stok Minus** aktif sementara saldo stok di gudang 0. | Lakukan **BTB (Pembelian)** atau **Penyesuaian Stok** terlebih dahulu, atau ubah aturan di **Sistem → Preferensi**. |

