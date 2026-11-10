'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createPembayaranPiutangAction, CreatePembayaranInput } from '../actions';
import { formatDateInput, formatRupiah, formatDate } from '@/lib/format';
import { Save, Wallet, DollarSign } from 'lucide-react';

interface CustomerOption {
  kode: string;
  nama: string;
}

interface InvoiceOption {
  id: number;
  noInvoice: string;
  tglInvoice: string;
  tglJatuhTempo: string;
  kodePelanggan: string;
  total: number;
  terbayar: number;
  sisaPiutang: number;
}

interface Props {
  customers: CustomerOption[];
  invoices: InvoiceOption[];
  defaultRekening: string;
}

interface AllocRow {
  invoiceId: number;
  noInvoice: string;
  sisaPiutang: number;
  bayar: number;
  potongan: number;
}

export function PembayaranCreateForm({
  customers,
  invoices,
  defaultRekening,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tglBayar, setTglBayar] = useState(formatDateInput(new Date()));
  const [kodePelanggan, setKodePelanggan] = useState('');
  const [caraBayar, setCaraBayar] = useState('BANK');
  const [noRekening, setNoRekening] = useState(defaultRekening);
  const [noGiro, setNoGiro] = useState('');
  const [tglGiro, setTglGiro] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // Allocations dictionary: invoiceId -> { bayar, potongan }
  const [allocations, setAllocations] = useState<Record<number, { bayar: number; potongan: number }>>({});

  const customerInvoices = invoices.filter((inv) => inv.kodePelanggan === kodePelanggan);

  function handleAllocChange(invId: number, field: 'bayar' | 'potongan', val: number) {
    const prev = allocations[invId] || { bayar: 0, potongan: 0 };
    setAllocations({
      ...allocations,
      [invId]: { ...prev, [field]: val },
    });
  }

  function handlePayFull(inv: InvoiceOption) {
    setAllocations({
      ...allocations,
      [inv.id]: { bayar: inv.sisaPiutang, potongan: 0 },
    });
  }

  function handleClear(invId: number) {
    const updated = { ...allocations };
    delete updated[invId];
    setAllocations(updated);
  }

  const totalBayar = Object.values(allocations).reduce((acc, a) => acc + (a.bayar || 0), 0);
  const totalPotongan = Object.values(allocations).reduce((acc, a) => acc + (a.potongan || 0), 0);
  const grandTotal = totalBayar + totalPotongan;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!kodePelanggan) {
      setError('Pilih pelanggan terlebih dahulu.');
      return;
    }

    const items: AllocRow[] = [];
    for (const [invIdStr, val] of Object.entries(allocations)) {
      const invId = Number(invIdStr);
      const inv = customerInvoices.find((x) => x.id === invId);
      if (inv && (val.bayar > 0 || val.potongan > 0)) {
        items.push({
          invoiceId: invId,
          noInvoice: inv.noInvoice,
          sisaPiutang: inv.sisaPiutang,
          bayar: val.bayar || 0,
          potongan: val.potongan || 0,
        });
      }
    }

    if (items.length === 0) {
      setError('Masukkan nominal pembayaran pada minimal 1 invoice.');
      return;
    }

    setLoading(true);
    try {
      const payload: CreatePembayaranInput = {
        tglBayar,
        kodePelanggan,
        caraBayar,
        noRekening,
        noGiro,
        tglGiro: tglGiro || undefined,
        keterangan,
        items,
      };

      const res = await createPembayaranPiutangAction(payload);
      if (res.success && res.id) {
        router.push(`/piutang/pembayaran/${res.id}`);
      } else {
        setError(res.error || 'Gagal menyimpan pembayaran piutang.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan sistem.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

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
          <Wallet size={18} style={{ color: 'var(--accent-primary)' }} />
          <h2 className="card-title">Informasi Penerimaan Pembayaran</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label required">Pelanggan</label>
              <select
                value={kodePelanggan}
                onChange={(e) => {
                  setKodePelanggan(e.target.value);
                  setAllocations({});
                }}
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
              <label className="form-label required">Tanggal Pembayaran</label>
              <input
                type="date"
                value={tglBayar}
                onChange={(e) => setTglBayar(e.target.value)}
                required
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label required">Cara Pembayaran</label>
              <select
                value={caraBayar}
                onChange={(e) => setCaraBayar(e.target.value)}
                className="form-select"
              >
                <option value="BANK">Transfer Bank</option>
                <option value="KAS">Kas / Tunai</option>
                <option value="GIRO">Cek / Bilyet Giro</option>
              </select>
            </div>

            <div>
              <label className="form-label">No. Rekening Tujuan</label>
              <input
                type="text"
                value={noRekening}
                onChange={(e) => setNoRekening(e.target.value)}
                placeholder="Nomor rekening bank penerima"
                className="form-input"
              />
            </div>

            {caraBayar === 'GIRO' && (
              <>
                <div>
                  <label className="form-label required">No. Cek / Bilyet Giro</label>
                  <input
                    type="text"
                    value={noGiro}
                    onChange={(e) => setNoGiro(e.target.value)}
                    placeholder="Contoh: BG-98214"
                    required
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Tanggal Jatuh Tempo Giro</label>
                  <input
                    type="date"
                    value={tglGiro}
                    onChange={(e) => setTglGiro(e.target.value)}
                    className="form-input"
                  />
                </div>
              </>
            )}
          </div>

          <div style={{ marginTop: '1rem' }}>
            <label className="form-label">Keterangan / Catatan Tambahan</label>
            <textarea
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              rows={2}
              placeholder="Catatan pelunasan, referensi slip transfer, dsb..."
              className="form-textarea"
            />
          </div>
        </div>
      </div>

      {/* Unpaid Invoices Table */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">
            Daftar Invoice Belum Lunas
            {kodePelanggan && ` (${customerInvoices.length} Faktur)`}
          </h2>
        </div>

        {!kodePelanggan ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Silakan pilih pelanggan di atas untuk memuat tagihan yang belum lunas.
          </div>
        ) : customerInvoices.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--success)' }}>
            ✓ Tidak ada invoice yang belum lunas untuk pelanggan ini.
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>No. Invoice</th>
                  <th>Tanggal</th>
                  <th>Jatuh Tempo</th>
                  <th style={{ textAlign: 'right' }}>Total Tagihan</th>
                  <th style={{ textAlign: 'right' }}>Terbayar</th>
                  <th style={{ textAlign: 'right' }}>Sisa Piutang</th>
                  <th style={{ textAlign: 'right', width: '180px' }}>Bayar (Rp)</th>
                  <th style={{ textAlign: 'right', width: '140px' }}>Potongan (Rp)</th>
                  <th style={{ textAlign: 'center', width: '120px' }}>Aksi Cepat</th>
                </tr>
              </thead>
              <tbody>
                {customerInvoices.map((inv) => {
                  const alloc = allocations[inv.id] || { bayar: 0, potongan: 0 };
                  return (
                    <tr key={inv.id}>
                      <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{inv.noInvoice}</td>
                      <td>{formatDate(inv.tglInvoice)}</td>
                      <td>{formatDate(inv.tglJatuhTempo)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                        {formatRupiah(inv.total)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                        {formatRupiah(inv.terbayar)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--danger)' }}>
                        {formatRupiah(inv.sisaPiutang)}
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max={inv.sisaPiutang}
                          step="any"
                          value={alloc.bayar || ''}
                          onChange={(e) => handleAllocChange(inv.id, 'bayar', Number(e.target.value))}
                          placeholder="0"
                          className="form-input"
                          style={{
                            textAlign: 'right',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            fontFamily: 'monospace',
                            borderColor: alloc.bayar > 0 ? 'var(--accent-primary)' : undefined,
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={alloc.potongan || ''}
                          onChange={(e) => handleAllocChange(inv.id, 'potongan', Number(e.target.value))}
                          placeholder="0"
                          className="form-input"
                          style={{ textAlign: 'right', fontSize: '0.85rem', fontFamily: 'monospace' }}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {alloc.bayar > 0 ? (
                          <button
                            type="button"
                            onClick={() => handleClear(inv.id)}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
                          >
                            Batal
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePayFull(inv)}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', color: 'var(--accent-primary)' }}
                          >
                            Lunas Penuh
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
        <div className="card" style={{ width: '100%', maxWidth: '420px' }}>
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Ringkasan Pembayaran</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total Uang Masuk</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--success)' }}>
                  {formatRupiah(totalBayar)}
                </span>
              </div>
              {totalPotongan > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Total Potongan / Diskon</span>
                  <span style={{ fontFamily: 'monospace' }}>{formatRupiah(totalPotongan)}</span>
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
                <span style={{ fontWeight: 700, fontSize: '1rem' }}>Total Pelunasan Piutang</span>
                <span style={{ fontWeight: 800, fontSize: '1.35rem', color: 'var(--accent-primary)', fontFamily: 'monospace' }}>
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
              <Link href="/piutang/pembayaran" className="btn btn-secondary" style={{ flex: 1 }}>
                Batal
              </Link>
              <button
                type="submit"
                disabled={loading || totalBayar <= 0}
                className="btn btn-primary"
                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Save size={16} />
                <span>{loading ? 'Menyimpan...' : 'Simpan Pembayaran'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
