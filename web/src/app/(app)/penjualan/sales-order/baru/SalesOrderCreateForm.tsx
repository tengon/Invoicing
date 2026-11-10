'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSalesOrderAction, CreateSoInput } from '../actions';
import { formatRupiah, formatDateInput } from '@/lib/format';
import { hitungTotalDokumen, ItemRowCalculation } from '@/lib/calculations';
import { Save, Plus, Trash2, ShoppingCart, DollarSign } from 'lucide-react';

interface AlamatKirimOption {
  id: number;
  label: string;
  alamat: string;
}

interface CustomerOption {
  kode: string;
  nama: string;
  alamat: string | null;
  kodeTop: string | null;
  alamatKirim: AlamatKirimOption[];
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
}

interface FormRow {
  kodeItem: string;
  keterangan: string;
  satuan: string;
  qty: number;
  hargaSatuan: number;
  diskonPersen: number;
  tglKirim: string;
}

export function SalesOrderCreateForm({
  customers,
  items,
  tops,
  defaultTarifPpn,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tglSo, setTglSo] = useState(formatDateInput(new Date()));
  const [kodePelanggan, setKodePelanggan] = useState('');
  const [alamatKirim, setAlamatKirim] = useState('');
  const [noPoPelanggan, setNoPoPelanggan] = useState('');
  const [tglPo, setTglPo] = useState('');
  const [kodeTop, setKodeTop] = useState('');
  const [tglKirim, setTglKirim] = useState('');
  const [namaPemesan, setNamaPemesan] = useState('');
  const [caraKirim, setCaraKirim] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // Tax and totals
  const [isPpn, setIsPpn] = useState(true);
  const [isIncPpn, setIsIncPpn] = useState(false);
  const [tarifPpn, setTarifPpn] = useState(defaultTarifPpn);
  const [diskonHeader, setDiskonHeader] = useState(0);
  const [uangMuka, setUangMuka] = useState(0);
  const [ongkosKirim, setOngkosKirim] = useState(0);

  // Rows
  const [rows, setRows] = useState<FormRow[]>([
    { kodeItem: '', keterangan: '', satuan: 'PCS', qty: 1, hargaSatuan: 0, diskonPersen: 0, tglKirim: '' },
  ]);

  function handleCustomerChange(kode: string) {
    setKodePelanggan(kode);
    const c = customers.find((x) => x.kode === kode);
    if (c) {
      if (c.kodeTop) setKodeTop(c.kodeTop);
      if (c.alamatKirim && c.alamatKirim.length > 0) {
        setAlamatKirim(c.alamatKirim[0].alamat);
      } else if (c.alamat) {
        setAlamatKirim(c.alamat);
      }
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
      newRows[idx] = {
        ...newRows[idx],
        kodeItem: '',
        keterangan: '',
        satuan: 'PCS',
        hargaSatuan: 0,
      };
    }
    setRows(newRows);
  }

  function handleRowChange<K extends keyof FormRow>(idx: number, field: K, val: FormRow[K]) {
    const newRows = [...rows];
    newRows[idx] = { ...newRows[idx], [field]: val };
    setRows(newRows);
  }

  function addRow() {
    setRows([...rows, { kodeItem: '', keterangan: '', satuan: 'PCS', qty: 1, hargaSatuan: 0, diskonPersen: 0, tglKirim: '' }]);
  }

  function removeRow(idx: number) {
    if (rows.length === 1) return;
    setRows(rows.filter((_, i) => i !== idx));
  }

  // Kalkulasi total
  const calcItems: ItemRowCalculation[] = rows.map((r) => ({
    qty: r.qty || 0,
    hargaSatuan: r.hargaSatuan || 0,
    diskonPersen: r.diskonPersen || 0,
  }));

  const totals = hitungTotalDokumen({
    items: calcItems,
    diskonHeader,
    uangMuka,
    ongkosKirim,
    materai: 0,
    tarifPpn,
    isPpn,
    isIncPpn,
    pakaiDppNilaiLain: false,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!kodePelanggan) {
      setError('Pilih pelanggan terlebih dahulu.');
      return;
    }

    const validRows = rows.filter((r) => r.kodeItem && r.qty > 0);
    if (validRows.length === 0) {
      setError('Minimal satu item barang dengan qty > 0 harus dipilih.');
      return;
    }

    setLoading(true);
    try {
      const payload: CreateSoInput = {
        tglSo,
        kodePelanggan,
        alamatKirim,
        noPoPelanggan,
        tglPo: tglPo || undefined,
        kodeTop,
        tglKirim: tglKirim || undefined,
        namaPemesan,
        caraKirim,
        isPpn,
        isIncPpn,
        tarifPpn,
        diskonHeader,
        uangMuka,
        ongkosKirim,
        keterangan,
        items: validRows.map((r) => ({
          kodeItem: r.kodeItem,
          keterangan: r.keterangan,
          satuan: r.satuan,
          qty: r.qty,
          hargaSatuan: r.hargaSatuan,
          diskonPersen: r.diskonPersen,
          tglKirim: r.tglKirim || undefined,
        })),
      };

      const res = await createSalesOrderAction(payload);
      if (res.success && res.id) {
        router.push(`/penjualan/sales-order/${res.id}`);
      } else {
        setError(res.error || 'Gagal menyimpan Sales Order.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan sistem.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const selectedCust = customers.find((c) => c.kode === kodePelanggan);

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          {error}
        </div>
      )}

      {/* Header Fields */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShoppingCart size={18} style={{ color: 'var(--accent-primary)' }} />
          <h2 className="card-title">Informasi Pesanan</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label required">Pelanggan</label>
              <select
                value={kodePelanggan}
                onChange={(e) => handleCustomerChange(e.target.value)}
                required
                className="form-select"
              >
                <option value="">-- Pilih Pelanggan --</option>
                {customers.map((c) => (
                  <option key={c.kode} value={c.kode}>
                    {c.kode} - {c.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label required">Tanggal Sales Order</label>
              <input
                type="date"
                value={tglSo}
                onChange={(e) => setTglSo(e.target.value)}
                required
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Term of Payment</label>
              <select
                value={kodeTop}
                onChange={(e) => setKodeTop(e.target.value)}
                className="form-select"
              >
                <option value="">-- Pilih TOP --</option>
                {tops.map((t) => (
                  <option key={t.kode} value={t.kode}>
                    {t.kode} ({t.nama})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">No. PO Pelanggan</label>
              <input
                type="text"
                value={noPoPelanggan}
                onChange={(e) => setNoPoPelanggan(e.target.value)}
                placeholder="Contoh: PO-2026/089"
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Tanggal PO</label>
              <input
                type="date"
                value={tglPo}
                onChange={(e) => setTglPo(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Target Tanggal Kirim</label>
              <input
                type="date"
                value={tglKirim}
                onChange={(e) => setTglKirim(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Dipesan Oleh</label>
              <input
                type="text"
                value={namaPemesan}
                onChange={(e) => setNamaPemesan(e.target.value)}
                placeholder="Nama kontak pemesan"
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Cara Pengiriman</label>
              <input
                type="text"
                value={caraKirim}
                onChange={(e) => setCaraKirim(e.target.value)}
                placeholder="Contoh: Kurir / Truk Internal / Ambil Sendiri"
                className="form-input"
              />
            </div>
          </div>

          <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label className="form-label">Alamat Pengiriman</label>
              {selectedCust && selectedCust.alamatKirim.length > 0 && (
                <div style={{ marginBottom: '0.35rem' }}>
                  <select
                    className="form-select"
                    style={{ fontSize: '0.8rem', padding: '0.3rem 0.5rem' }}
                    onChange={(e) => {
                      const sel = selectedCust.alamatKirim.find((x) => x.id === Number(e.target.value));
                      if (sel) setAlamatKirim(sel.alamat);
                    }}
                  >
                    <option value="">-- Pilih dari Alamat Kirim Tersimpan --</option>
                    {selectedCust.alamatKirim.map((ak) => (
                      <option key={ak.id} value={ak.id}>
                        {ak.label} - {ak.alamat}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <textarea
                value={alamatKirim}
                onChange={(e) => setAlamatKirim(e.target.value)}
                rows={2}
                placeholder="Alamat lengkap lokasi pengiriman barang..."
                className="form-textarea"
              />
            </div>

            <div>
              <label className="form-label">Keterangan / Catatan Pesanan</label>
              <textarea
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                rows={2}
                placeholder="Catatan khusus pelanggan atau syarat pesanan..."
                className="form-textarea"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Item Lines */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div
          className="card-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <h2 className="card-title">Daftar Barang & Jasa</h2>
          <button type="button" onClick={addRow} className="btn btn-secondary btn-sm">
            <Plus size={14} />
            <span>Tambah Baris</span>
          </button>
        </div>

        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>#</th>
                <th style={{ minWidth: '220px' }}>Barang / Jasa</th>
                <th style={{ minWidth: '180px' }}>Keterangan Baris</th>
                <th style={{ width: '90px' }}>Satuan</th>
                <th style={{ width: '90px', textAlign: 'right' }}>Qty</th>
                <th style={{ width: '130px', textAlign: 'right' }}>Harga Satuan</th>
                <th style={{ width: '80px', textAlign: 'right' }}>Diskon %</th>
                <th style={{ width: '130px', textAlign: 'right' }}>Jumlah (Net)</th>
                <th style={{ width: '50px' }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const rowGross = (row.qty || 0) * (row.hargaSatuan || 0);
                const rowDisc = row.diskonPersen ? (rowGross * row.diskonPersen) / 100 : 0;
                const rowNet = Math.max(0, rowGross - rowDisc);
                return (
                  <tr key={idx}>
                    <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td>
                      <select
                        value={row.kodeItem}
                        onChange={(e) => handleItemChange(idx, e.target.value)}
                        className="form-select"
                        style={{ fontSize: '0.85rem' }}
                        required
                      >
                        <option value="">-- Pilih Barang --</option>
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
                        onChange={(e) => handleRowChange(idx, 'keterangan', e.target.value)}
                        placeholder="Keterangan item..."
                        className="form-input"
                        style={{ fontSize: '0.85rem' }}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={row.satuan}
                        onChange={(e) => handleRowChange(idx, 'satuan', e.target.value)}
                        className="form-input"
                        style={{ fontSize: '0.85rem' }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0.0001"
                        step="any"
                        value={row.qty}
                        onChange={(e) => handleRowChange(idx, 'qty', Number(e.target.value))}
                        className="form-input"
                        style={{ textAlign: 'right', fontSize: '0.85rem' }}
                        required
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={row.hargaSatuan}
                        onChange={(e) => handleRowChange(idx, 'hargaSatuan', Number(e.target.value))}
                        className="form-input"
                        style={{ textAlign: 'right', fontSize: '0.85rem' }}
                        required
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={row.diskonPersen}
                        onChange={(e) => handleRowChange(idx, 'diskonPersen', Number(e.target.value))}
                        className="form-input"
                        style={{ textAlign: 'right', fontSize: '0.85rem' }}
                      />
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                      {formatRupiah(rowNet)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        disabled={rows.length === 1}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.25rem', color: 'var(--danger)' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Calculation & Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.25rem', alignItems: 'start' }}>
        {/* Settings Pajak & Tambahan */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Pengaturan Pajak & Tambahan</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isPpn}
                    onChange={(e) => setIsPpn(e.target.checked)}
                  />
                  <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Kenakan PPN</span>
                </label>

                {isPpn && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={isIncPpn}
                      onChange={(e) => setIsIncPpn(e.target.checked)}
                    />
                    <span style={{ fontSize: '0.9rem' }}>Harga Termasuk PPN (Include)</span>
                  </label>
                )}
              </div>

              {isPpn && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Tarif PPN:</span>
                  <input
                    type="number"
                    value={tarifPpn}
                    onChange={(e) => setTarifPpn(Number(e.target.value))}
                    step="0.5"
                    className="form-input"
                    style={{ width: '80px', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                  />
                  <span style={{ fontSize: '0.85rem' }}>%</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginTop: '0.5rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Diskon Faktur (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={diskonHeader}
                    onChange={(e) => setDiskonHeader(Number(e.target.value))}
                    className="form-input"
                    style={{ fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Uang Muka (DP)</label>
                  <input
                    type="number"
                    min="0"
                    value={uangMuka}
                    onChange={(e) => setUangMuka(Number(e.target.value))}
                    className="form-input"
                    style={{ fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Ongkos Kirim</label>
                  <input
                    type="number"
                    min="0"
                    value={ongkosKirim}
                    onChange={(e) => setOngkosKirim(Number(e.target.value))}
                    className="form-input"
                    style={{ fontSize: '0.85rem' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ringkasan Nilai */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Ringkasan Total Pesanan</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal Produk</span>
                <span style={{ fontFamily: 'monospace' }}>{formatRupiah(totals.subtotal)}</span>
              </div>
              {(totals.diskonDetailTotal + totals.diskonHeader) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--danger)' }}>
                  <span>Diskon Total</span>
                  <span style={{ fontFamily: 'monospace' }}>- {formatRupiah(totals.diskonDetailTotal + totals.diskonHeader)}</span>
                </div>
              )}
              {uangMuka > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--accent-primary)' }}>
                  <span>Uang Muka (DP)</span>
                  <span style={{ fontFamily: 'monospace' }}>- {formatRupiah(uangMuka)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Dasar Pengenaan Pajak (DPP)</span>
                <span style={{ fontFamily: 'monospace' }}>{formatRupiah(totals.dpp)}</span>
              </div>
              {isPpn && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>PPN ({tarifPpn}%)</span>
                  <span style={{ fontFamily: 'monospace' }}>{formatRupiah(totals.ppn)}</span>
                </div>
              )}
              {ongkosKirim > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Ongkos Kirim</span>
                  <span style={{ fontFamily: 'monospace' }}>{formatRupiah(ongkosKirim)}</span>
                </div>
              )}
              <div
                style={{
                  borderTop: '2px solid var(--border)',
                  paddingTop: '0.75rem',
                  marginTop: '0.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>Total Nilai SO</span>
                <span style={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--accent-primary)', fontFamily: 'monospace' }}>
                  {formatRupiah(totals.total)}
                </span>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
              <Link href="/penjualan/sales-order" className="btn btn-secondary" style={{ flex: 1 }}>
                Batal
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Save size={16} />
                <span>{loading ? 'Menyimpan...' : 'Simpan Sales Order'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
