import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  const customers = await db.pelanggan.findMany({
    where: { aktif: true },
    orderBy: { kode: 'asc' },
  });

  const lines: string[] = [];
  lines.push('LT,NPWP,NAMA,JALAN,BLOK,NOMOR,RT,RW,KECAMATAN,KELURAHAN,KABUPATEN,PROPINSI,KODE_POS,NOMOR_TELEPON');

  for (const c of customers) {
    const npwp = (c.npwp || '000000000000000').replace(/\D/g, '');
    const nama = `"${(c.namaWp || c.nama).replace(/"/g, '""')}"`;
    const jalan = `"${(c.alamatWp || c.alamat || '-').replace(/"/g, '""')}"`;
    const telp = c.noTelp || '';

    lines.push(`LT,${npwp},${nama},${jalan},,,,,,,,,,,${telp}`);
  }

  const csvContent = lines.join('\r\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="efaktur_lawan_transaksi.csv"',
    },
  });
}
