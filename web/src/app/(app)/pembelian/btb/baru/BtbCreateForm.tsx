'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBtbAction } from '../actions';
import { formatRupiah } from '@/lib/format';
import { Plus, Trash2, Save } from 'lucide-react';

interface Props {
  suppliers: { kode: string; nama: string }[];
  gudangs: { kode: string; nama: string }[];
  pos: { id: number; noPo: string; kodeSupplier: string }[];
  items: { kode: string; nama: string; satuan: string; hargaJual1: number }[];
}

export function BtbCreateForm({ suppliers, gudangs, pos, items }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];

  const [tglBtb, setTglBtb] = useState(today);
  const [kodeSupplier, setKodeSupplier] = useState(suppliers[0]?.kode || '');
  const [kodeGudang, setKodeGudang] = useState(gudangs[0]?.kode || '');
  const [poId, setPoId] = useState('');
  const [noSjSupplier, setNoSjSupplier] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [rows, setRows] = useState([
    { kodeItem: items[0]?.kode || '', qty: 1, hargaSatuan: items[0]?.hargaJual1 || 0 },
  ]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredPos = pos.filter((p) => !kodeSupplier || p.kodeSupplier === kodeSupplier);
  const totalNilai = rows.reduce((acc, r) => acc + r.qty * r.hargaSatuan, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createBtbAction({
        tglBtb,
        kodeGudang,
        kodeSupplier,
        poId: poId ? Number(poId) : undefined,
        noSjSupplier,
        keterangan,
        items: rows,
      });
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan BTB.');
      } else {
        router.push('/pembelian/btb');
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="card" style={{ marginBottom: '1rem', padding: '0.85rem 1rem', borderColor: 'var(--danger)', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">Informasi Penerimaan Barang</h2>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Tanggal BTB</label>
            <input type="date" className="form-input" value={tglBtb} onChange={(e) => setTglBtb(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Supplier</label>
            <select className="form-select" value={kodeSupplier} onChange={(e) => { setKodeSupplier(e.target.value); setPoId(''); }} required>
              {suppliers.map((s) => (
                <option key={s.kode} value={s.kode}>{s.kode} - {s.nama}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Gudang Penerima</label>
            <select className="form-select" value={kodeGudang} onChange={(e) => setKodeGudang(e.target.value)} required>
              {gudangs.map((g) => (
                <option key={g.kode} value={g.kode}>{g.kode} - {g.nama}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Referensi PO (Opsional)</label>
            <select className="form-select" value={poId} onChange={(e) => setPoId(e.target.value)}>
              <option value="">-- Tanpa Referensi PO --</option>
              {filteredPos.map((p) => (
                <option key={p.id} value={p.id}>{p.noPo}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">No. Surat Jalan Supplier</label>
            <input type="text" className="form-input" value={noSjSupplier} onChange={(e) => setNoSjSupplier(e.target.value)} placeholder="Contoh: SJ-SUP-001" />
          </div>
          <div className="form-group">
            <label className="form-label">Keterangan</label>
            <input type="text" className="form-input" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Catatan penerimaan" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Item Barang Diterima</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setRows([...rows, { kodeItem: items[0]?.kode || '', qty: 1, hargaSatuan: items[0]?.hargaJual1 || 0 }])}
          >
            <Plus size={14} /> Tambah Baris
          </button>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Barang</th>
                <th style={{ width: '130px' }}>Qty Diterima</th>
                <th style={{ width: '190px' }}>Harga Satuan HPP (Rp)</th>
                <th style={{ width: '190px', textAlign: 'right' }}>Subtotal</th>
                <th style={{ width: '60px' }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    <select
                      className="form-select"
                      value={r.kodeItem}
                      onChange={(e) => {
                        const found = items.find((it) => it.kode === e.target.value);
                        const copy = [...rows];
                        copy[i] = { ...copy[i], kodeItem: e.target.value, hargaSatuan: found?.hargaJual1 || 0 };
                        setRows(copy);
                      }}
                    >
                      {items.map((it) => (
                        <option key={it.kode} value={it.kode}>{it.kode} - {it.nama} ({it.satuan})</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      className="form-input"
                      value={r.qty}
                      onChange={(e) => {
                        const copy = [...rows];
                        copy[i].qty = Number(e.target.value);
                        setRows(copy);
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="form-input"
                      value={r.hargaSatuan}
                      onChange={(e) => {
                        const copy = [...rows];
                        copy[i].hargaSatuan = Number(e.target.value);
                        setRows(copy);
                      }}
                    />
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                    {formatRupiah(r.qty * r.hargaSatuan)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {rows.length > 1 && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '0.95rem' }}>
          Total Nilai Penerimaan: <strong style={{ color: 'var(--accent-primary)', fontSize: '1.15rem' }}>{formatRupiah(totalNilai)}</strong>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} />
          <span>{saving ? 'Menyimpan...' : 'Simpan Bukti Terima Barang'}</span>
        </button>
      </div>
    </form>
  );
}

