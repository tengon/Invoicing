'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPurchaseOrderAction } from '../actions';
import { formatRupiah } from '@/lib/format';
import { Plus, Trash2, Save } from 'lucide-react';

interface Props {
  suppliers: { kode: string; nama: string; kodeTop: string | null }[];
  items: { kode: string; nama: string; satuan: string; hargaJual1: number }[];
  tops: { kode: string; nama: string }[];
  defaultTarifPpn: number;
}

export function PurchaseOrderCreateForm({ suppliers, items, tops, defaultTarifPpn }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];

  const [tglPo, setTglPo] = useState(today);
  const [kodeSupplier, setKodeSupplier] = useState(suppliers[0]?.kode || '');
  const [kodeTop, setKodeTop] = useState(suppliers[0]?.kodeTop || tops[0]?.kode || '');
  const [noPenawaran, setNoPenawaran] = useState('');
  const [tglKirim, setTglKirim] = useState(today);
  const [isPpn, setIsPpn] = useState(true);
  const [tarifPpn, setTarifPpn] = useState(defaultTarifPpn);
  const [keterangan, setKeterangan] = useState('');
  const [rows, setRows] = useState([
    { kodeItem: items[0]?.kode || '', satuan: items[0]?.satuan || 'PCS', qty: 1, hargaSatuan: items[0]?.hargaJual1 || 0, diskonPersen: 0 },
  ]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const dpp = rows.reduce((acc, r) => {
    const gross = r.qty * r.hargaSatuan;
    const disc = (gross * (r.diskonPersen || 0)) / 100;
    return acc + (gross - disc);
  }, 0);
  const ppn = isPpn ? Math.round((dpp * tarifPpn) / 100) : 0;
  const total = dpp + ppn;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createPurchaseOrderAction({
        tglPo,
        kodeSupplier,
        kodeTop,
        noPenawaran,
        tglKirim,
        isPpn,
        tarifPpn,
        keterangan,
        items: rows,
      });
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan Purchase Order.');
      } else {
        router.push('/pembelian/po');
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
          <h2 className="card-title">Informasi Header PO</h2>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Tanggal PO</label>
            <input type="date" className="form-input" value={tglPo} onChange={(e) => setTglPo(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Supplier</label>
            <select
              className="form-select"
              value={kodeSupplier}
              onChange={(e) => {
                setKodeSupplier(e.target.value);
                const s = suppliers.find((sup) => sup.kode === e.target.value);
                if (s?.kodeTop) setKodeTop(s.kodeTop);
              }}
              required
            >
              {suppliers.map((s) => (
                <option key={s.kode} value={s.kode}>{s.kode} - {s.nama}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Term of Payment (TOP)</label>
            <select className="form-select" value={kodeTop} onChange={(e) => setKodeTop(e.target.value)}>
              {tops.map((t) => (
                <option key={t.kode} value={t.kode}>{t.kode} - {t.nama}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">No. Penawaran Supplier</label>
            <input type="text" className="form-input" value={noPenawaran} onChange={(e) => setNoPenawaran(e.target.value)} placeholder="Opsional" />
          </div>
          <div className="form-group">
            <label className="form-label">Rencana Tgl Kirim</label>
            <input type="date" className="form-input" value={tglKirim} onChange={(e) => setTglKirim(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">PPN (%)</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input type="checkbox" checked={isPpn} onChange={(e) => setIsPpn(e.target.checked)} />
              <input type="number" step="0.01" className="form-input" value={tarifPpn} onChange={(e) => setTarifPpn(Number(e.target.value))} disabled={!isPpn} />
            </div>
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Catatan / Keterangan</label>
            <input type="text" className="form-input" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Catatan pesanan pembelian" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Daftar Barang Dipesan</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              setRows([...rows, { kodeItem: items[0]?.kode || '', satuan: items[0]?.satuan || 'PCS', qty: 1, hargaSatuan: items[0]?.hargaJual1 || 0, diskonPersen: 0 }])
            }
          >
            <Plus size={14} /> Tambah Baris
          </button>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Barang</th>
                <th style={{ width: '90px' }}>Satuan</th>
                <th style={{ width: '110px' }}>Qty</th>
                <th style={{ width: '170px' }}>Harga Beli (Rp)</th>
                <th style={{ width: '100px' }}>Diskon (%)</th>
                <th style={{ width: '170px', textAlign: 'right' }}>Jumlah Net</th>
                <th style={{ width: '50px' }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const gross = r.qty * r.hargaSatuan;
                const net = gross - (gross * (r.diskonPersen || 0)) / 100;
                return (
                  <tr key={i}>
                    <td>
                      <select
                        className="form-select"
                        value={r.kodeItem}
                        onChange={(e) => {
                          const found = items.find((it) => it.kode === e.target.value);
                          const copy = [...rows];
                          copy[i] = {
                            ...copy[i],
                            kodeItem: e.target.value,
                            satuan: found?.satuan || 'PCS',
                            hargaSatuan: found?.hargaJual1 || 0,
                          };
                          setRows(copy);
                        }}
                      >
                        {items.map((it) => (
                          <option key={it.kode} value={it.kode}>{it.kode} - {it.nama}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input type="text" className="form-input" value={r.satuan} readOnly />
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
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        className="form-input"
                        value={r.diskonPersen}
                        onChange={(e) => {
                          const copy = [...rows];
                          copy[i].diskonPersen = Number(e.target.value);
                          setRows(copy);
                        }}
                      />
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                      {formatRupiah(net)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {rows.length > 1 && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '0.95rem' }}>
          DPP: <strong>{formatRupiah(dpp)}</strong> • PPN: <strong>{formatRupiah(ppn)}</strong> • Total PO:{' '}
          <strong style={{ color: 'var(--accent-primary)', fontSize: '1.15rem' }}>{formatRupiah(total)}</strong>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} />
          <span>{saving ? 'Menyimpan...' : 'Simpan Purchase Order'}</span>
        </button>
      </div>
    </form>
  );
}

