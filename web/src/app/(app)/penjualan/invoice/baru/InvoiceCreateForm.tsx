'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createInvoiceAction, CreateInvoiceInput } from '../actions';
import { formatRupiah, formatDateInput } from '@/lib/format';
import { hitungTotalDokumen, ItemRowCalculation } from '@/lib/calculations';
import {
  Save,
  Plus,
  Trash2,
  FileText,
  DollarSign,
  Building,
} from 'lucide-react';

interface CustomerOption {
  kode: string;
  nama: string;
  kodeTop: string | null;
  kodeTransaksiFp: string;
}

interface ItemOption {
  kode: string;
  nama: string;
  satuan: string;
  hargaJual1: number;
}

interface TopOption {
  kode: string;
  nama: string;
  jumlahHari: number;
}

interface Props {
  customers: CustomerOption[];
  items: ItemOption[];
  tops: TopOption[];
  defaultTarifPpn: number;
  defaultPakaiDppNilaiLain: boolean;
}

interface FormRow {
  kodeItem: string;
  keterangan: string;
  satuan: string;
  qty: number;
  hargaSatuan: number;
  diskonPersen: number;
}

export function InvoiceCreateForm({
  customers,
  items,
  tops,
  defaultTarifPpn,
  defaultPakaiDppNilaiLain,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tglInvoice, setTglInvoice] = useState(formatDateInput(new Date()));
  const [kodePelanggan, setKodePelanggan] = useState('');
  const [noPoPelanggan, setNoPoPelanggan] = useState('');
  const [kodeTop, setKodeTop] = useState('');
  const [catatan, setCatatan] = useState('');

  // Tax and totals options
  const [isPpn, setIsPpn] = useState(true);
  const [isIncPpn, setIsIncPpn] = useState(false);
  const [pakaiDppNilaiLain, setPakaiDppNilaiLain] = useState(defaultPakaiDppNilaiLain);
  const [tarifPpn, setTarifPpn] = useState(defaultTarifPpn);
  const [diskonHeader, setDiskonHeader] = useState(0);
  const [uangMuka, setUangMuka] = useState(0);
  const [ongkosKirim, setOngkosKirim] = useState(0);
  const [materai, setMaterai] = useState(0);

  // Rows
  const [rows, setRows] = useState<FormRow[]>([
    { kodeItem: '', keterangan: '', satuan: 'PCS', qty: 1, hargaSatuan: 0, diskonPersen: 0 },
  ]);

  function handleCustomerChange(kode: string) {
    setKodePelanggan(kode);
    const c = customers.find((x) => x.kode === kode);
    if (c && c.kodeTop) {
      setKodeTop(c.kodeTop);
    }
  }

  function handleItemChange(idx: number, kodeItem: string) {
    const item = items.find((x) => x.kode === kodeItem);
    const newRows = [...rows];
    if (item) {
      newRows[idx] = {
        ...newRows[idx],
        kodeItem: item.kode,
        keterangan: item.nama,
        satuan: item.satuan,
        hargaSatuan: item.hargaJual1,
      };
    } else {
      newRows[idx].kodeItem = kodeItem;
    }
    setRows(newRows);
  }

  function updateRow(idx: number, field: keyof FormRow, value: unknown) {
    const newRows = [...rows];
    newRows[idx] = { ...newRows[idx], [field]: value };
    setRows(newRows);
  }

  function addRow() {
    setRows([
      ...rows,
      { kodeItem: '', keterangan: '', satuan: 'PCS', qty: 1, hargaSatuan: 0, diskonPersen: 0 },
    ]);
  }

  function removeRow(idx: number) {
    if (rows.length === 1) return;
    setRows(rows.filter((_, i) => i !== idx));
  }

  // Live calculation
  const calcItems: ItemRowCalculation[] = rows.map((r) => ({
    qty: Number(r.qty) || 0,
    hargaSatuan: Number(r.hargaSatuan) || 0,
    diskonPersen: Number(r.diskonPersen) || 0,
  }));

  const totals = hitungTotalDokumen({
    items: calcItems,
    diskonHeader: Number(diskonHeader) || 0,
    uangMuka: Number(uangMuka) || 0,
    ongkosKirim: Number(ongkosKirim) || 0,
    materai: Number(materai) || 0,
    tarifPpn: Number(tarifPpn) || 12,
    isPpn,
    isIncPpn,
    pakaiDppNilaiLain,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!kodePelanggan) {
      setError('Silakan pilih Pelanggan.');
      return;
    }

    const validRows = rows.filter((r) => r.kodeItem && r.qty > 0);
    if (validRows.length === 0) {
      setError('Tambahkan minimal 1 baris item barang.');
      return;
    }

    setLoading(true);

    const payload: CreateInvoiceInput = {
      tglInvoice,
      kodePelanggan,
      noPoPelanggan,
      kodeTop: kodeTop || undefined,
      isPpn,
      isIncPpn,
      pakaiDppNilaiLain,
      tarifPpn: Number(tarifPpn),
      diskonHeader: Number(diskonHeader),
      uangMuka: Number(uangMuka),
      ongkosKirim: Number(ongkosKirim),
      materai: Number(materai),
      catatan,
      items: validRows.map((r) => ({
        kodeItem: r.kodeItem,
        keterangan: r.keterangan,
        satuan: r.satuan,
        qty: Number(r.qty),
        hargaSatuan: Number(r.hargaSatuan),
        diskonPersen: Number(r.diskonPersen) || 0,
      })),
    };

    try {
      const res = await createInvoiceAction(payload);
      if (res.success && res.invoiceId) {
        router.push(`/penjualan/invoice/${res.invoiceId}`);
      } else {
        setError(res.error || 'Gagal menyimpan invoice.');
      }
    } catch {
      setError('Terjadi kendala saat menyimpan invoice.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div
          style={{
            padding: '0.85rem 1rem',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#f87171',
            marginBottom: '1.25rem',
          }}
        >
          {error}
        </div>
      )}

      {/* Header Info */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <Building size={18} style={{ color: 'var(--accent-primary)' }} />
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Informasi Dokumen & Pelanggan</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Tanggal Invoice *</label>
            <input
              type="date"
              required
              value={tglInvoice}
              onChange={(e) => setTglInvoice(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Pelanggan *</label>
            <select
              required
              value={kodePelanggan}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="form-select"
            >
              <option value="">Pilih Pelanggan...</option>
              {customers.map((c) => (
                <option key={c.kode} value={c.kode}>
                  {c.kode} - {c.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Syarat Pembayaran (TOP)</label>
            <select
              value={kodeTop}
              onChange={(e) => setKodeTop(e.target.value)}
              className="form-select"
            >
              <option value="">Pilih TOP...</option>
              {tops.map((t) => (
                <option key={t.kode} value={t.kode}>
                  {t.nama} ({t.jumlahHari} Hari)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">No. PO Pelanggan</label>
            <input
              type="text"
              value={noPoPelanggan}
              onChange={(e) => setNoPoPelanggan(e.target.value)}
              placeholder="Nomor PO Pembeli"
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} style={{ color: 'var(--accent-info)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Rincian Barang & Jasa</h2>
          </div>
          <button type="button" onClick={addRow} className="btn btn-secondary btn-sm">
            <Plus size={14} />
            <span>Tambah Baris</span>
          </button>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '22%' }}>Barang / Jasa</th>
                <th style={{ width: '26%' }}>Deskripsi Baris</th>
                <th style={{ width: '10%' }}>Satuan</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Qty</th>
                <th style={{ width: '15%', textAlign: 'right' }}>Harga Satuan</th>
                <th style={{ width: '12%', textAlign: 'right' }}>Diskon (%)</th>
                <th style={{ width: '15%', textAlign: 'right' }}>Jumlah</th>
                <th style={{ width: '5%', textAlign: 'center' }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const gross = row.qty * row.hargaSatuan;
                const disc = row.diskonPersen ? (gross * row.diskonPersen) / 100 : 0;
                const lineTotal = Math.max(0, gross - disc);

                return (
                  <tr key={idx}>
                    <td>
                      <select
                        required
                        value={row.kodeItem}
                        onChange={(e) => handleItemChange(idx, e.target.value)}
                        className="form-select"
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                      >
                        <option value="">Pilih Item...</option>
                        {items.map((it) => (
                          <option key={it.kode} value={it.kode}>
                            {it.kode} - {it.nama}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        value={row.keterangan}
                        onChange={(e) => updateRow(idx, 'keterangan', e.target.value)}
                        placeholder="Keterangan item..."
                        className="form-input"
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={row.satuan}
                        onChange={(e) => updateRow(idx, 'satuan', e.target.value)}
                        className="form-input"
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0.0001"
                        step="any"
                        value={row.qty}
                        onChange={(e) => updateRow(idx, 'qty', Number(e.target.value))}
                        className="form-input"
                        style={{ padding: '0.4rem 0.6rem', textAlign: 'right', fontSize: '0.85rem' }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={row.hargaSatuan}
                        onChange={(e) => updateRow(idx, 'hargaSatuan', Number(e.target.value))}
                        className="form-input"
                        style={{ padding: '0.4rem 0.6rem', textAlign: 'right', fontSize: '0.85rem' }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={row.diskonPersen}
                        onChange={(e) => updateRow(idx, 'diskonPersen', Number(e.target.value))}
                        className="form-input"
                        style={{ padding: '0.4rem 0.6rem', textAlign: 'right', fontSize: '0.85rem' }}
                      />
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {formatRupiah(lineTotal)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        disabled={rows.length === 1}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: rows.length === 1 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Calculation & Options */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Catatan & Opsi Pajak */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <DollarSign size={18} style={{ color: 'var(--accent-warning)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Pengaturan Pajak & Catatan</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isPpn}
                onChange={(e) => setIsPpn(e.target.checked)}
              />
              <span>Dikenakan PPN (Pajak Pertambahan Nilai)</span>
            </label>

            {isPpn && (
              <>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer', marginLeft: '1.5rem' }}>
                  <input
                    type="checkbox"
                    checked={isIncPpn}
                    onChange={(e) => setIsIncPpn(e.target.checked)}
                  />
                  <span>Harga jual sudah termasuk PPN (Include)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer', marginLeft: '1.5rem' }}>
                  <input
                    type="checkbox"
                    checked={pakaiDppNilaiLain}
                    onChange={(e) => setPakaiDppNilaiLain(e.target.checked)}
                  />
                  <span>Gunakan DPP Nilai Lain (Faktor 11/12 tarif 12%)</span>
                </label>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginLeft: '1.5rem' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Tarif PPN:</span>
                  <input
                    type="number"
                    value={tarifPpn}
                    onChange={(e) => setTarifPpn(Number(e.target.value))}
                    style={{ width: '70px' }}
                    className="form-input"
                  />
                  <span style={{ fontSize: '0.85rem' }}>%</span>
                </div>
              </>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Catatan / Keterangan Pembayaran</label>
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan rekening pembayaran atau instruksi pengiriman"
              className="form-textarea"
            />
          </div>
        </div>

        {/* Totals Summary */}
        <div className="card" style={{ background: 'var(--bg-secondary)' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem' }}>Ringkasan Nilai Transaksi</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal:</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(totals.subtotal)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Diskon Faktur (Rp):</span>
              <input
                type="number"
                min="0"
                value={diskonHeader}
                onChange={(e) => setDiskonHeader(Number(e.target.value))}
                className="form-input"
                style={{ width: '140px', padding: '0.3rem 0.5rem', textAlign: 'right' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Uang Muka (DP):</span>
              <input
                type="number"
                min="0"
                value={uangMuka}
                onChange={(e) => setUangMuka(Number(e.target.value))}
                className="form-input"
                style={{ width: '140px', padding: '0.3rem 0.5rem', textAlign: 'right' }}
              />
            </div>

            <div style={{ height: '1px', background: 'var(--border)', margin: '0.25rem 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Dasar Pengenaan Pajak (DPP):</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(totals.dpp)}</span>
            </div>

            {isPpn && pakaiDppNilaiLain && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                <span>DPP Nilai Lain (11/12):</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(totals.dppNilaiLain)}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>PPN ({tarifPpn}%):</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatRupiah(totals.ppn)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Ongkos Kirim:</span>
              <input
                type="number"
                min="0"
                value={ongkosKirim}
                onChange={(e) => setOngkosKirim(Number(e.target.value))}
                className="form-input"
                style={{ width: '140px', padding: '0.3rem 0.5rem', textAlign: 'right' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Materai:</span>
              <input
                type="number"
                min="0"
                value={materai}
                onChange={(e) => setMaterai(Number(e.target.value))}
                className="form-input"
                style={{ width: '140px', padding: '0.3rem 0.5rem', textAlign: 'right' }}
              />
            </div>

            <div style={{ height: '2px', background: 'var(--border)', margin: '0.5rem 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Total Tagihan:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '1.35rem', color: 'var(--accent-primary)' }}>
                {formatRupiah(totals.total)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <Link href="/penjualan/invoice" className="btn btn-secondary">
          Batal
        </Link>
        <button type="submit" disabled={loading} className="btn btn-primary">
          <Save size={16} />
          <span>{loading ? 'Menyimpan Invoice...' : 'Simpan & Terbitkan Invoice'}</span>
        </button>
      </div>
    </form>
  );
}
