import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const bulan = parseInt(searchParams.get('bulan') || `${new Date().getMonth() + 1}`);
  const tahun = parseInt(searchParams.get('tahun') || `${new Date().getFullYear()}`);

  const startDate = new Date(tahun, bulan - 1, 1);
  const endDate = new Date(tahun, bulan, 0, 23, 59, 59, 999);

  const fakturList = await db.fakturPajak.findMany({
    where: {
      tglFaktur: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      pelanggan: true,
      details: true,
      invoice: { select: { noInvoice: true } },
    },
    orderBy: { noFaktur: 'asc' },
  });

  const lines: string[] = [];

  // Header definisi e-Faktur DJP
  lines.push(
    'FK,KD_JENIS_TRANSAKSI,FG_PENGGANTI,NOMOR_FAKTUR,MASA_PAJAK,TAHUN_PAJAK,TANGGAL_FAKTUR,NPWP,NAMA,ALAMAT_LENGKAP,JUMLAH_DPP,JUMLAH_PPN,JUMLAH_PPNBM,ID_KETERANGAN_TAMBAHAN,FG_UANG_MUKA,UANG_MUKA_DPP,UANG_MUKA_PPN,UANG_MUKA_PPNBM,REFERENSI'
  );
  lines.push(
    'LT,NPWP,NAMA,JALAN,BLOK,NOMOR,RT,RW,KECAMATAN,KELURAHAN,KABUPATEN,PROPINSI,KODE_POS,NOMOR_TELEPON'
  );
  lines.push('OF,KODE_OBJEK,NAMA,HARGA_SATUAN,JUMLAH_BARANG,HARGA_TOTAL,DISKON,DPP,PPN,TARIF_PPNBM,PPNBM');

  for (const fp of fakturList) {
    // Normalisasi nomor faktur DJP (16 digit, e.g. 010.001-26.00000001)
    const rawNo = fp.noFaktur.replace(/\D/g, '');
    const kdJenis = rawNo.length >= 2 ? rawNo.slice(0, 2) : '01';
    const fgPengganti = rawNo.length >= 3 ? rawNo.slice(2, 3) : '0';
    const cleanNo = rawNo.length > 3 ? rawNo.slice(3) : rawNo;

    const tglStr = new Date(fp.tglFaktur).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).replace(/\//g, '/');

    const cleanNpwp = (fp.pelanggan.npwp || '000000000000000').replace(/\D/g, '');
    const nama = `"${(fp.pelanggan.namaWp || fp.pelanggan.nama).replace(/"/g, '""')}"`;
    const alamat = `"${(fp.pelanggan.alamatWp || fp.pelanggan.alamat || '-').replace(/"/g, '""')}"`;

    const dpp = Math.round(Number(fp.dpp));
    const ppn = Math.round(Number(fp.ppn));
    const refNo = fp.invoice?.noInvoice || fp.referensi || '';

    // Baris Header Faktur (FK)
    lines.push(
      `FK,${kdJenis},${fgPengganti},${cleanNo},${bulan},${tahun},${tglStr},${cleanNpwp},${nama},${alamat},${dpp},${ppn},0,,,0,0,0,0,"${refNo}"`
    );

    // Baris Objek Faktur (OF)
    for (const d of fp.details) {
      const namaItem = `"${d.nama.replace(/"/g, '""')}"`;
      const hrgSatuan = Math.round(Number(d.hargaSatuan));
      const qty = Number(d.qty);
      const hrgTotal = Math.round(qty * hrgSatuan);
      const diskon = Math.round(Number(d.diskon));
      const dppItem = Math.round(Number(d.jumlah));
      const ppnItem = Math.round(dppItem * (Number(fp.tarifPpn) / 100));

      lines.push(
        `OF,${d.kodeItem || ''},${namaItem},${hrgSatuan},${qty},${hrgTotal},${diskon},${dppItem},${ppnItem},0,0`
      );
    }
  }

  const csvContent = lines.join('\r\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="efaktur_keluaran_${tahun}_${String(bulan).padStart(2, '0')}.csv"`,
    },
  });
}
