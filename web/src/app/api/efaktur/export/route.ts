import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tahun = Number(searchParams.get('tahun') || new Date().getFullYear());
  const masa = Number(searchParams.get('masa') || new Date().getMonth() + 1);

  // Cari Faktur Pajak pada masa dan tahun tersebut
  const startDate = new Date(tahun, masa - 1, 1);
  const endDate = new Date(tahun, masa, 0, 23, 59, 59);

  const fakturs = await db.fakturPajak.findMany({
    where: {
      tglFaktur: {
        gte: startDate,
        lte: endDate,
      },
      isBatal: false,
    },
    include: {
      pelanggan: true,
      details: true,
    },
    orderBy: { noFaktur: 'asc' },
  });

  const lines: string[] = [];

  // Header Format e-Faktur DJP
  lines.push('FK,KD_JENIS_TRANSAKSI,FG_PENGGANTI,NOMOR_FAKTUR,MASA_PAJAK,TAHUN_PAJAK,TANGGAL_FAKTUR,NPWP,NAMA,ALAMAT_LENGKAP,JUMLAH_DPP,JUMLAH_PPN,JUMLAH_PPNBM,ID_KETERANGAN_TAMBAHAN,FG_UANG_MUKA,UANG_MUKA_DPP,UANG_MUKA_PPN,UANG_MUKA_PPNBM,REFERENSI,KODE_DOKUMEN_PENDUKUNG');
  lines.push('LT,NPWP,NAMA,JALAN,BLOK,NOMOR,RT,RW,KECAMATAN,KELURAHAN,KABUPATEN,PROPINSI,KODE_POS,NOMOR_TELEPON');
  lines.push('OF,KODE_OBJEK,NAMA,HARGA_SATUAN,JUMLAH_BARANG,HARGA_TOTAL,DISKON,DPP,PPN,TARIF_PPNBM,PPNBM');

  for (const fp of fakturs) {
    const tgl = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(fp.tglFaktur)).replace(/\//g, '/');

    const cleanNpwp = (fp.pelanggan.npwp || '000000000000000').replace(/[^0-9]/g, '');

    // Baris FK (Faktur Pajak Header)
    const fkLine = [
      'FK',
      `"${fp.kodeTransaksi}"`,
      `"${fp.kodeStatus}"`,
      `"${fp.noFaktur.replace(/[^0-9]/g, '')}"`,
      masa,
      tahun,
      `"${tgl}"`,
      `"${cleanNpwp}"`,
      `"${fp.pelanggan.namaWp || fp.pelanggan.nama}"`,
      `"${fp.pelanggan.alamatWp || fp.pelanggan.alamat || '-'}"`,
      Math.round(Number(fp.dpp)),
      Math.round(Number(fp.ppn)),
      0, // PPnBM
      '""',
      0, // FG Uang Muka
      0,
      0,
      0,
      `"${fp.referensi || ''}"`,
      '""',
    ].join(',');
    lines.push(fkLine);

    // Baris OF (Objek Faktur / Item Details)
    for (const d of fp.details) {
      const ofLine = [
        'OF',
        `"${d.kodeBarangPajak || d.kodeItem || 'BRG'}"`,
        `"${d.nama.replace(/"/g, '""')}"`,
        Math.round(Number(d.hargaSatuan)),
        Number(d.qty),
        Math.round(Number(d.jumlah)),
        Math.round(Number(d.diskon)),
        Math.round(Number(d.jumlah)),
        Math.round((Number(d.jumlah) * Number(fp.tarifPpn)) / 100),
        0, // Tarif PPnBM
        0, // PPnBM
      ].join(',');
      lines.push(ofLine);
    }
  }

  const csvContent = lines.join('\r\n');
  const filename = `efaktur_ppn_${tahun}_${String(masa).padStart(2, '0')}.csv`;

  return new NextResponse(csvContent, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
