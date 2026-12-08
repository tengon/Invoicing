# Invoicing System and Marketing – Versi Desktop

Aplikasi web Next.js (`../web`) yang dibungkus sebagai aplikasi desktop Windows menggunakan **Electron**,
dengan **PostgreSQL 17 embedded** (tanpa Docker / tanpa instal Postgres terpisah). Sepenuhnya offline.

## Cara kerja

1. Electron menjalankan PostgreSQL lokal (port `54329`, hanya `127.0.0.1`).
2. Peluncuran pertama: `initdb` → buat DB `ias` → jalankan `init.sql` (dari `schema.prisma`) → jalankan seed
   (user `Admin` / `invoicing`).
3. Menjalankan server Next.js standalone di port acak `127.0.0.1`, lalu membukanya di jendela aplikasi.
4. Saat aplikasi ditutup, server dan database dihentikan dengan rapi.

Data pengguna tersimpan di `%APPDATA%\Invoicing System and Marketing\`:

| Path | Isi |
|---|---|
| `pgdata\` | File database PostgreSQL |
| `config.json` | JWT secret, password & port DB (dibuat otomatis per instalasi) |
| `app.log` | Log aplikasi (untuk troubleshooting) |

> Data dari versi lama (`%APPDATA%\invoicing Invoicing\`) dipindahkan otomatis saat aplikasi pertama kali dibuka.

## Build

```powershell
cd desktop
npm install               # setujui install script bila diminta npm:
                          # npm install-scripts approve electron esbuild electron-winstaller @embedded-postgres/windows-x64
npm run dist              # build web + siapkan build/ + buat installer di dist/
```

- `npm run prepare:server` – hanya build web & menyiapkan `build/`
- `npm start` – jalankan versi dev (butuh `build/` sudah disiapkan)

> Jika menjalankan dari terminal VS Code / IDE berbasis Electron, hapus dulu variabel
> `ELECTRON_RUN_AS_NODE` (`Remove-Item Env:ELECTRON_RUN_AS_NODE`), kalau tidak Electron berjalan sebagai Node biasa.

## Catatan penting

- **Perubahan skema**: `init.sql` hanya dijalankan pada database kosong. Bila `schema.prisma` berubah di versi
  berikutnya, perlu mekanisme migrasi (disarankan beralih ke `prisma migrate` dan menjalankan
  `migrate deploy` saat startup).
- **Backup**: cukup tutup aplikasi lalu salin folder `%APPDATA%\Invoicing System and Marketing\`.
- Uninstall aplikasi **tidak** menghapus data di `%APPDATA%`.
