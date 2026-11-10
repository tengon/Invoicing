export interface ItemRowCalculation {
  qty: number;
  hargaSatuan: number;
  diskonPersen?: number;
  diskon?: number;
}

export interface HeaderCalculationInput {
  items: ItemRowCalculation[];
  diskonHeaderPersen?: number;
  diskonHeader?: number;
  uangMuka?: number;
  ongkosKirim?: number;
  materai?: number;
  tarifPpn?: number; // default 12%
  tarifPph22?: number; // default 0%
  isPpn?: boolean;
  isIncPpn?: boolean;
  pakaiDppNilaiLain?: boolean;
}

export interface DocumentTotals {
  subtotal: number;
  diskonDetailTotal: number;
  diskonHeader: number;
  uangMuka: number;
  dpp: number;
  dppNilaiLain: number;
  ppn: number;
  pph22: number;
  ongkosKirim: number;
  materai: number;
  total: number;
}

export function hitungBarisItem(row: ItemRowCalculation) {
  const gross = row.qty * row.hargaSatuan;
  let diskon = row.diskon || 0;
  if (row.diskonPersen && row.diskonPersen > 0) {
    diskon = (gross * row.diskonPersen) / 100;
  }
  const jumlah = Math.max(0, gross - diskon);
  return {
    gross,
    diskon,
    jumlah,
  };
}

export function hitungTotalDokumen(input: HeaderCalculationInput): DocumentTotals {
  let subtotal = 0;
  let diskonDetailTotal = 0;

  for (const item of input.items) {
    const res = hitungBarisItem(item);
    diskonDetailTotal += res.diskon;
    subtotal += res.jumlah;
  }

  let diskonHeader = input.diskonHeader || 0;
  if (input.diskonHeaderPersen && input.diskonHeaderPersen > 0) {
    diskonHeader = (subtotal * input.diskonHeaderPersen) / 100;
  }

  const uangMuka = input.uangMuka || 0;
  const ongkosKirim = input.ongkosKirim || 0;
  const materai = input.materai || 0;
  const tarifPpn = input.isPpn ? (input.tarifPpn ?? 12) : 0;
  const tarifPph22 = input.tarifPph22 || 0;

  let dpp = Math.max(0, subtotal - diskonHeader - uangMuka);
  let ppn = 0;

  if (input.isPpn && tarifPpn > 0) {
    if (input.isIncPpn) {
      // Nilai sudah termasuk PPN -> Ekstrak DPP
      dpp = dpp / (1 + tarifPpn / 100);
      ppn = dpp * (tarifPpn / 100);
    } else {
      // Nilai belum termasuk PPN
      if (input.pakaiDppNilaiLain && tarifPpn === 12) {
        // Aturan DPP Nilai Lain 11/12
        const dppNilaiLain = (dpp * 11) / 12;
        ppn = dppNilaiLain * (tarifPpn / 100);
      } else {
        ppn = dpp * (tarifPpn / 100);
      }
    }
  }

  const dppNilaiLain =
    input.pakaiDppNilaiLain && tarifPpn === 12 ? (dpp * 11) / 12 : dpp;

  const pph22 = tarifPph22 > 0 ? dpp * (tarifPph22 / 100) : 0;
  const total = dpp + ppn + ongkosKirim + materai;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    diskonDetailTotal: Math.round(diskonDetailTotal * 100) / 100,
    diskonHeader: Math.round(diskonHeader * 100) / 100,
    uangMuka: Math.round(uangMuka * 100) / 100,
    dpp: Math.round(dpp * 100) / 100,
    dppNilaiLain: Math.round(dppNilaiLain * 100) / 100,
    ppn: Math.round(ppn * 100) / 100,
    pph22: Math.round(pph22 * 100) / 100,
    ongkosKirim: Math.round(ongkosKirim * 100) / 100,
    materai: Math.round(materai * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}
