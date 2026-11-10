'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPembayaranHutangAction } from '../actions';
import { formatRupiah } from '@/lib/format';
import { Save } from 'lucide-react';

interface UnpaidInvoiceBeli {
  id: number;
  noInvoice: string;
  noInvoiceSupplier: string | null;
  kodeSupplier: string;
  sisaHutang: number;
}

interface Props {
  suppliers: { kode: string; nama: string }[];
  invoices: UnpaidInvoiceBeli[];
}

export function PembayaranHutangCreateForm({ suppliers, invoices }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split('T')[0];

  const [tglBukti, setTglBukti] = useState(today);
  const [kodeSupplier, setKodeSupplier] = useState(suppliers[0]?.kode || '');
  const [metodeBayar, setMetodeBayar] = useState('TRANSFER');
  const [noRef, setNoRef] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [allocations, setAllocations] = useState<Record<number, { bayar: number; potongan: number }>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const supplierInvoices = invoices.filter((i) => i.kodeSupplier === kodeSupplier);

  const totalBayar = supplierInvoices.reduce((acc, inv) => acc + (allocations[inv.id]?.bayar || 0), 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const items = supplierInvoices.map((inv) => ({
        invoiceId: inv.id,
        noInvoice: inv.noInvoice,
        bayar: allocations[inv.id]?.bayar || 0,
        potongan: allocations[inv.id]?.potongan || 0,
      }));
      const res = await createPembayaranHutangAction({
        tglBukti,
        kodeSupplier,
        metodeBayar,
        noRef,
        keterangan,
        items,
      });
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan pembayaran hutang.');
      } else {
        router.push('/pembelian/pembayaran');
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
          <h2 className="card-title">Informasi Pembayaran</h2>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Tanggal Bayar</label>
            <input type="date" className="form-input" value={tglBukti} onChange={(e) => setTglBukti(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Supplier</label>
            <select className="form-select" value={kodeSupplier} onChange={(e) => setKodeSupplier(e.target.value)} required>
              {suppliers.map((s) => (
                <option key={s.kode} value={s.kode}>{s.kode} - {s.nama}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Metode Pembayaran</label>
            <select className="form-select" value={metodeBayar} onChange={(e) => setMetodeBayar(e.target.value)}>
              <option value="TRANSFER">TRANSFER BANK</option>
              <option value="KAS">KAS TUNAI</option>
              <option value="GIRO">CEK / GIRO</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">No. Referensi / Giro</label>
            <input type="text" className="form-input" value={noRef} onChange={(e) => setNoRef(e.target.value)} placeholder="Opsional" />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Keterangan</label>
            <input type="text" className="form-input" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Catatan pembayaran hutang" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">Alokasi Tagihan Supplier Belum Lunas</h2>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>No. Bukti</th>
                <th>No. Inv Supplier</th>
                <th style={{ textAlign: 'right' }}>Sisa Hutang</th>
                <th style={{ width: '200px' }}>Jumlah Dibayar (Rp)</th>
                <th style={{ width: '180px' }}>Potongan (Rp)</th>
                <th style={{ width: '110px' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {supplierInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    Tidak ada invoice pembelian belum lunas untuk supplier ini.
                  </td>
                </tr>
              ) : (
                supplierInvoices.map((inv) => {
                  const cur = allocations[inv.id] || { bayar: 0, potongan: 0 };
                  return (
                    <tr key={inv.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{inv.noInvoice}</td>
                      <td>{inv.noInvoiceSupplier || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                        {formatRupiah(inv.sisaHutang)}
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-input"
                          value={cur.bayar}
                          onChange={(e) =>
                            setAllocations({
                              ...allocations,
                              [inv.id]: { ...cur, bayar: Number(e.target.value) },
                            })
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-input"
                          value={cur.potongan}
                          onChange={(e) =>
                            setAllocations({
                              ...allocations,
                              [inv.id]: { ...cur, potongan: Number(e.target.value) },
                            })
                          }
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setAllocations({
                              ...allocations,
                              [inv.id]: { bayar: inv.sisaHutang, potongan: 0 },
                            })
                          }
                        >
                          Lunasi
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '0.95rem' }}>
          Total Pembayaran: <strong style={{ color: 'var(--accent-primary)', fontSize: '1.15rem' }}>{formatRupiah(totalBayar)}</strong>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={16} />
          <span>{saving ? 'Menyimpan...' : 'Simpan Pembayaran Hutang'}</span>
        </button>
      </div>
    </form>
  );
}

