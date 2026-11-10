/**
 * Fungsi konversi angka menjadi kata-kata terbilang bahasa Indonesia
 * Sesuai format standar Krishand Invoicing & perpajakan Indonesia
 */
export function terbilang(n: number | bigint | string): string {
  const num = typeof n === 'bigint' ? Number(n) : typeof n === 'string' ? Math.round(Number(n)) : Math.round(n);
  if (isNaN(num) || num === 0) return 'Nol Rupiah';

  const angka = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];

  function toWords(x: number): string {
    if (x < 12) return angka[x];
    if (x < 20) return toWords(x - 10) + ' Belas';
    if (x < 100) return toWords(Math.floor(x / 10)) + ' Puluh ' + toWords(x % 10);
    if (x < 200) return 'Seratus ' + toWords(x - 100);
    if (x < 1000) return toWords(Math.floor(x / 100)) + ' Ratus ' + toWords(x % 100);
    if (x < 2000) return 'Seribu ' + toWords(x - 1000);
    if (x < 1000000) return toWords(Math.floor(x / 1000)) + ' Ribu ' + toWords(x % 1000);
    if (x < 1000000000) return toWords(Math.floor(x / 1000000)) + ' Juta ' + toWords(x % 1000000);
    if (x < 1000000000000) return toWords(Math.floor(x / 1000000000)) + ' Miliar ' + toWords(x % 1000000000);
    return toWords(Math.floor(x / 1000000000000)) + ' Triliun ' + toWords(x % 1000000000000);
  }

  const absNum = Math.abs(num);
  const words = toWords(absNum).trim().replace(/\s+/g, ' ');
  const prefix = num < 0 ? 'Minus ' : '';
  return `${prefix}${words} Rupiah`;
}

export const terbilangRupiah = terbilang;
