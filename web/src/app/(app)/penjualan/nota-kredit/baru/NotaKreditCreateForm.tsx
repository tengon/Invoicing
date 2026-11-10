'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createNotaKreditAction } from '../actions';
import { formatRupiah } from '@/lib/format';
import { Plus, Trash2, Save } from 'lucide-react';

interface Props {
  customers: { kode: string; nama: string }[];
  invoices: { id: number; noInvoice: string; kodePelanggan: string }[];
}

export function NotaKreditCreateForm({ customers, invoices }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];

  const [tglNk, setTglNk] = useState(today);
  const [kodePelanggan, setKodePelanggan] = useState(customers[0]?.kode || '');
  const [invoiceId, setInvoiceId] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [rows, setRows] = useState([{ keterangan: 'Potongan harga / klaim penjualan', jumlah: 0 }]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredInvoices = invoices.filter((i) => !kodePelanggan || i.kodePelanggan === kodePelanggan);
  const total = rows.reduce((acc, r) => acc + r.jumlah, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createNotaKreditAction({
        tglNk,
        kodePelanggan,
        invoiceId: invoiceId ? Number(invoiceId) : undefined,
        keterangan,
        items: rows,
      });
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan Nota Kredit.');
      } else {
        router.push('/penjualan/nota-kredit');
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
          <h2 className="card-title">Informasi Nota Kredit</h2>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Tanggal Nota Kredit</label>
            <input type="date" className="form-input" value={tglNk} onChange={(e) => setTglNk(e.target.value)} required />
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
            <label className="form-label">Keterangan Umum</label>
            <input type="text" className="form-input" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Catatan Nota Kredit" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">Rincian Potongan / Klaim</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRows([...rows, { keterangan: '', jumlah: 0 }])}>
            <Plus size={14} /> Tambah Baris
          </button>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Uraian / Keterangan</th>
                <th style={{ width: '240px' }}>Jumlah (Rp)</th>
                <th style={{ width: '60px' }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    <input
                      type="text"
                      className="form-input"
                      value={r.keterangan}
                      onChange={(e) => {
                        const copy = [...rows];
                        copy[i].keterangan = e.target.value;
                        setRows(copy);
                      }}
                      placeholder="Deskripsi potongan"
                      required
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="form-input"
                      value={r.jumlah}
                      onChange={(e) => {
                        const copy = [...rows];
                        copy[i].jumlah = Number(e.target.value);
                        setRows(copy);
                      }}
                      required
                    />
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
          Total Nota Kredit: <strong style={{ color: 'var(--accent-primary)', fontSize: '1.15rem' }}>{formatRupiah(total)}</strong>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} />
          <span>{saving ? 'Menyimpan...' : 'Simpan Nota Kredit'}</span>
        </button>
      </div>
    </form>
  );
}

