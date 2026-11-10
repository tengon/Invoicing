import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  const items = await db.item.findMany({
    where: { aktif: true },
    orderBy: { kode: 'asc' },
  });

  const lines: string[] = [];
  lines.push('OB,KODE_OBJEK,NAMA,HARGA_SATUAN');

  for (const it of items) {
    const nama = `"${it.nama.replace(/"/g, '""')}"`;
    const hrg = Math.round(Number(it.hargaJual1));
    lines.push(`OB,${it.kode},${nama},${hrg}`);
  }

  const csvContent = lines.join('\r\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="efaktur_barang_jasa.csv"',
    },
  });
}
