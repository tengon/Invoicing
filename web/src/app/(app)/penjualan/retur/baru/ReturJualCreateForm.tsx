'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createReturJualAction } from '../actions';
import { formatRupiah } from '@/lib/format';
import { Plus, Trash2, Save } from 'lucide-react';

interface Props {
  customers: { kode: string; nama: string }[];
  gudangs: { kode: string; nama: string }[];
  invoices: { id: number; noInvoice: string; kodePelanggan: string }[];
  items: { kode: string; nama: string; satuan: string; hargaJual1: number }[];
  defaultTarifPpn: number;
}

export function ReturJualCreateForm({ customers, gudangs, invoices, items, defaultTarifPpn }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];

  const [tglRetur, setTglRetur] = useState(today);
  const [kodePelanggan, setKodePelanggan] = useState(customers[0]?.kode || '');
  const [invoiceId, setInvoiceId] = useState<string>('');
  const [kodeGudang, setKodeGudang] = useState(gudangs[0]?.kode || '');
  const [tarifPpn, setTarifPpn] = useState(defaultTarifPpn);
  const [keterangan, setKeterangan] = useState('');
  const [rows, setRows] = useState([
    { kodeItem: items[0]?.kode || '', satuan: items[0]?.satuan || 'PCS', qty: 1, hargaSatuan: items[0]?.hargaJual1 || 0 },
  ]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredInvoices = invoices.filter((i) => !kodePelanggan || i.kodePelanggan === kodePelanggan);

  const subtotal = rows.reduce((acc, r) => acc + r.qty * r.hargaSatuan, 0);
  const ppn = Math.round((subtotal * tarifPpn) / 100);
  const total = subtotal + ppn;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createReturJualAction({
        tglRetur,
        kodePelanggan,
        invoiceId: invoiceId ? Number(invoiceId) : undefined,
        kodeGudang,
        tarifPpn,
        keterangan,
        items: rows,
      });
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan retur penjualan.');
      } else {
        router.push('/penjualan/retur');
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
          <h2 className="card-title">Informasi Header Retur</h2>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Tanggal Retur</label>
            <input type="date" className="form-input" value={tglRetur} onChange={(e) => setTglRetur(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Pelanggan</label>
            <select className="form-select" value={kodePelanggan} onChange={(e) => { setKodePelanggan(e.target.value); setInvoiceId(''); }} required>
              {customers.map((c) => (
                <option key={c.kode} value={c.kode}>{c.kode} - {c.nama}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Invoice Terkait (Opsional)</label>
            <select className="form-select" value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
              <option value="">-- Tanpa Referensi Invoice --</option>
              {filteredInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>{inv.noInvoice}</option>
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
            <label className="form-label">Tarif PPN (%)</label>
            <input type="number" step="0.01" className="form-input" value={tarifPpn} onChange={(e) => setTarifPpn(Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label className="form-label">Alasan / Keterangan</label>
            <input type="text" className="form-input" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Contoh: Barang rusak saat pengiriman" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Item Barang yang Diretur</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              setRows([...rows, { kodeItem: items[0]?.kode || '', satuan: items[0]?.satuan || 'PCS', qty: 1, hargaSatuan: items[0]?.hargaJual1 || 0 }])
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
                <th style={{ width: '100px' }}>Satuan</th>
                <th style={{ width: '120px' }}>Qty Retur</th>
                <th style={{ width: '180px' }}>Harga Satuan (Rp)</th>
                <th style={{ width: '180px', textAlign: 'right' }}>Subtotal</th>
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
          DPP: <strong>{formatRupiah(subtotal)}</strong> • PPN: <strong>{formatRupiah(ppn)}</strong> • Total Retur:{' '}
          <strong style={{ color: 'var(--accent-primary)', fontSize: '1.15rem' }}>{formatRupiah(total)}</strong>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} />
          <span>{saving ? 'Menyimpan...' : 'Simpan Retur Penjualan'}</span>
        </button>
      </div>
    </form>
  );
}

