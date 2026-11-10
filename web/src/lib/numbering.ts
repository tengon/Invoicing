import { db } from './db';

export async function generateNoBukti(
  jenisDok: string,
  date: Date = new Date()
): Promise<string> {
  const yyyy = date.getFullYear().toString();
  const yy = yyyy.substring(2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');

  // Cari format penomoran
  const format = await db.formatNoBukti.findUnique({
    where: { jenisDok },
  });

  const pola = format?.pola || `${jenisDok}/{YYYY}/{MM}/{NNNN}`;
  const reset = format?.reset || 'bulanan';

  let kunci = 'ALL';
  if (reset === 'bulanan') {
    kunci = `${yyyy}${mm}`;
  } else if (reset === 'tahunan') {
    kunci = yyyy;
  }

  // Atomically increment counter
  const counter = await db.counterNoBukti.upsert({
    where: {
      jenisDok_kunci: {
        jenisDok,
        kunci,
      },
    },
    update: {
      terakhir: { increment: 1 },
    },
    create: {
      jenisDok,
      kunci,
      terakhir: 1,
    },
  });

  const seq = counter.terakhir;

  let hasil = pola
    .replace('{YYYY}', yyyy)
    .replace('{YY}', yy)
    .replace('{MM}', mm);

  // Ganti digit padding {NNNN}, {NNNNN}, dsb
  hasil = hasil.replace(/\{N+\}/g, (match) => {
    const digits = match.length - 2; // Kurangi { dan }
    return String(seq).padStart(digits, '0');
  });

  return hasil;
}
