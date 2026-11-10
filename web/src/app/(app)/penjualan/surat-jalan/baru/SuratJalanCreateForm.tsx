'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSuratJalanAction, CreateSjInput } from '../actions';
import { formatDateInput } from '@/lib/format';
import { Save, Plus, Trash2, Truck } from 'lucide-react';

interface AlamatKirimOption {
  id: number;
  label: string;
  alamat: string;
}

interface CustomerOption {
  kode: string;
  nama: string;
  alamat: string | null;
  alamatKirim: AlamatKirimOption[];
}

interface ItemOption {
  kode: string;
  nama: string;
  satuan: string;
}

interface WarehouseOption {
  kode: string;
  nama: string;
}

interface OpenSoOption {
  id: number;
  noSo: string;
  kodePelanggan: string;
}

interface PreselectedSo {
  id: number;
  noSo: string;
  kodePelanggan: string;
  noPoPelanggan: string;
  alamatKirim: string;
  caraKirim: string;
  details: {
    soDetailId: number;
    kodeItem: string;
    namaItem: string;
    satuan: string;
    qtySisa: number;
  }[];
}

interface Props {
  customers: CustomerOption[];
  items: ItemOption[];
  warehouses: WarehouseOption[];
  openSoList: OpenSoOption[];
  preselectedSo: PreselectedSo | null;
}

interface FormRow {
  kodeItem: string;
  keterangan: string;
  satuan: string;
  qty: number;
  soDetailId?: number;
}

export function SuratJalanCreateForm({
  customers,
  items,
  warehouses,
  openSoList,
  preselectedSo,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tglSj, setTglSj] = useState(formatDateInput(new Date()));
  const [kodeGudang, setKodeGudang] = useState(warehouses[0]?.kode || '');
  const [kodePelanggan, setKodePelanggan] = useState(preselectedSo?.kodePelanggan || '');
  const [soId, setSoId] = useState<number | undefined>(preselectedSo?.id || undefined);
  const [noPoPelanggan, setNoPoPelanggan] = useState(preselectedSo?.noPoPelanggan || '');
  const [alamatKirim, setAlamatKirim] = useState(preselectedSo?.alamatKirim || '');
  const [caraKirim, setCaraKirim] = useState(preselectedSo?.caraKirim || '');
  const [noKendaraan, setNoKendaraan] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // Rows initialization
  const initialRows: FormRow[] = preselectedSo && preselectedSo.details.length > 0
    ? preselectedSo.details.map((d) => ({
        kodeItem: d.kodeItem,
        keterangan: d.namaItem,
        satuan: d.satuan,
        qty: d.qtySisa > 0 ? d.qtySisa : 1,
        soDetailId: d.soDetailId,
      }))
    : [{ kodeItem: '', keterangan: '', satuan: 'PCS', qty: 1 }];

  const [rows, setRows] = useState<FormRow[]>(initialRows);

  function handleCustomerChange(kode: string) {
    setKodePelanggan(kode);
    const c = customers.find((x) => x.kode === kode);
    if (c) {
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
      };
    } else {
      newRows[idx] = {
        ...newRows[idx],
        kodeItem: '',
        keterangan: '',
        satuan: 'PCS',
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
    setRows([...rows, { kodeItem: '', keterangan: '', satuan: 'PCS', qty: 1 }]);
  }

  function removeRow(idx: number) {
    if (rows.length === 1) return;
    setRows(rows.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!kodeGudang) {
      setError('Pilih gudang asal pengeluaran barang.');
      return;
    }
    if (!kodePelanggan) {
      setError('Pilih pelanggan tujuan pengiriman.');
      return;
    }

    const validRows = rows.filter((r) => r.kodeItem && r.qty > 0);
    if (validRows.length === 0) {
      setError('Minimal satu item barang dengan kuantum > 0 harus dipilih.');
      return;
    }

    setLoading(true);
    try {
      const payload: CreateSjInput = {
        tglSj,
        kodeGudang,
        kodePelanggan,
        soId,
        noPoPelanggan,
        alamatKirim,
        caraKirim,
        noKendaraan,
        keterangan,
        items: validRows.map((r) => ({
          kodeItem: r.kodeItem,
          keterangan: r.keterangan,
          satuan: r.satuan,
          qty: r.qty,
          soDetailId: r.soDetailId,
        })),
      };

      const res = await createSuratJalanAction(payload);
      if (res.success && res.id) {
        router.push(`/penjualan/surat-jalan/${res.id}`);
      } else {
        setError(res.error || 'Gagal menyimpan Surat Jalan.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan sistem.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const selectedCust = customers.find((c) => c.kode === kodePelanggan);
  const filteredSoList = kodePelanggan
    ? openSoList.filter((s) => s.kodePelanggan === kodePelanggan)
    : openSoList;

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          {error}
        </div>
      )}

      {/* Header Info */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Truck size={18} style={{ color: 'var(--accent-primary)' }} />
          <h2 className="card-title">Informasi Pengiriman & Surat Jalan</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label required">Gudang Pengeluaran</label>
              <select
                value={kodeGudang}
                onChange={(e) => setKodeGudang(e.target.value)}
                required
                className="form-select"
              >
                {warehouses.map((w) => (
                  <option key={w.kode} value={w.kode}>
                    {w.kode} - {w.nama}
                  </option>
                ))}
              </select>
            </div>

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
              <label className="form-label required">Tanggal Surat Jalan</label>
              <input
                type="date"
                value={tglSj}
                onChange={(e) => setTglSj(e.target.value)}
                required
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Tarik dari Sales Order (Opsional)</label>
              <select
                value={soId || ''}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : undefined;
                  setSoId(val);
                }}
                className="form-select"
              >
                <option value="">-- Tanpa Sales Order (Bebas) --</option>
                {filteredSoList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.noSo} ({s.kodePelanggan})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">No. Kendaraan (Plat Nomor)</label>
              <input
                type="text"
                value={noKendaraan}
                onChange={(e) => setNoKendaraan(e.target.value)}
                placeholder="Contoh: B 9123 KRA"
                className="form-input"
              />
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
              <label className="form-label">Cara Pengiriman</label>
              <input
                type="text"
                value={caraKirim}
                onChange={(e) => setCaraKirim(e.target.value)}
                placeholder="Contoh: Armada Truk Sendiri / JNE / Ekspedisi"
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
                placeholder="Alamat lengkap lokasi bongkar/kirim barang..."
                className="form-textarea"
              />
            </div>

            <div>
              <label className="form-label">Keterangan / Catatan Pengiriman</label>
              <textarea
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                rows={2}
                placeholder="Instruksi pengantaran barang atau catatan kurir..."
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
          <h2 className="card-title">Daftar Barang yang Dikirim</h2>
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
                <th style={{ minWidth: '240px' }}>Barang</th>
                <th style={{ minWidth: '200px' }}>Keterangan Item</th>
                <th style={{ width: '100px' }}>Satuan</th>
                <th style={{ width: '120px', textAlign: 'right' }}>Kuantum (Qty)</th>
                <th style={{ width: '50px' }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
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
                      placeholder="Nama spesifikasi barang..."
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
                      style={{ textAlign: 'right', fontSize: '0.85rem', fontWeight: 600 }}
                      required
                    />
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '2rem' }}>
        <Link href="/penjualan/surat-jalan" className="btn btn-secondary" style={{ width: '120px' }}>
          Batal
        </Link>
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px', justifyContent: 'center' }}
        >
          <Save size={16} />
          <span>{loading ? 'Menyimpan...' : 'Simpan Surat Jalan'}</span>
        </button>
      </div>
    </form>
  );
}
