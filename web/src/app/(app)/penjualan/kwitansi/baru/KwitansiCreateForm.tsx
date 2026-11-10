'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createKwitansiAction, CreateKwitansiInput } from '../actions';
import { formatDateInput } from '@/lib/format';
import { terbilangRupiah } from '@/lib/terbilang';
import { Save, Receipt } from 'lucide-react';

interface CustomerOption {
  kode: string;
  nama: string;
}

interface PreselectedInvoice {
  id: number;
  noInvoice: string;
  kodePelanggan: string;
  sisaTagihan: number;
}

interface Props {
  customers: CustomerOption[];
  defaultFooter: string;
  preselectedInvoice: PreselectedInvoice | null;
}

export function KwitansiCreateForm({
  customers,
  defaultFooter,
  preselectedInvoice,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tglKwitansi, setTglKwitansi] = useState(formatDateInput(new Date()));
  const [kodePelanggan, setKodePelanggan] = useState(preselectedInvoice?.kodePelanggan || '');
  const [invoiceId] = useState<number | undefined>(preselectedInvoice?.id || undefined);
  const [nilai, setNilai] = useState<number>(preselectedInvoice?.sisaTagihan || 0);
  const [untukPembayaran, setUntukPembayaran] = useState(
    preselectedInvoice ? `Pelunasan Invoice No. ${preselectedInvoice.noInvoice}` : ''
  );
  const [footer, setFooter] = useState(defaultFooter);

  const liveTerbilang = nilai > 0 ? terbilangRupiah(nilai) : 'Nol Rupiah';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!kodePelanggan) {
      setError('Pilih pelanggan terlebih dahulu.');
      return;
    }
    if (!nilai || nilai <= 0) {
      setError('Nilai pembayaran kwitansi harus lebih besar dari 0.');
      return;
    }
    if (!untukPembayaran.trim()) {
      setError('Keterangan "Untuk Pembayaran" wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const payload: CreateKwitansiInput = {
        tglKwitansi,
        kodePelanggan,
        invoiceId,
        nilai,
        untukPembayaran,
        footer,
      };

      const res = await createKwitansiAction(payload);
      if (res.success && res.id) {
        router.push(`/penjualan/kwitansi/${res.id}`);
      } else {
        setError(res.error || 'Gagal menyimpan Kwitansi.');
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

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Receipt size={18} style={{ color: 'var(--accent-primary)' }} />
          <h2 className="card-title">Rincian Kwitansi</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
            <div>
              <label className="form-label required">Telah Diterima Dari (Pelanggan)</label>
              <select
                value={kodePelanggan}
                onChange={(e) => setKodePelanggan(e.target.value)}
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
              <label className="form-label required">Tanggal Kwitansi</label>
              <input
                type="date"
                value={tglKwitansi}
                onChange={(e) => setTglKwitansi(e.target.value)}
                required
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label required">Jumlah Uang Diterima (Rp)</label>
              <input
                type="number"
                min="1"
                step="any"
                value={nilai}
                onChange={(e) => setNilai(Number(e.target.value))}
                required
                className="form-input"
                style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '1rem' }}
              />
            </div>
          </div>

          {/* Terbilang Box */}
          <div
            style={{
              marginTop: '1.25rem',
              background: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '0.25rem' }}>
              Terbilang:
            </div>
            <div style={{ fontSize: '1rem', fontStyle: 'italic', fontWeight: 600, color: 'var(--text-primary)' }}>
              # {liveTerbilang} #
            </div>
          </div>

          <div style={{ marginTop: '1.25rem' }}>
            <label className="form-label required">Untuk Pembayaran</label>
            <textarea
              value={untukPembayaran}
              onChange={(e) => setUntukPembayaran(e.target.value)}
              rows={2}
              placeholder="Contoh: Pembayaran atas Invoice No. INV/2026/02/0001 perihal pengadaan seragam kerja..."
              required
              className="form-textarea"
            />
          </div>

          <div style={{ marginTop: '1rem' }}>
            <label className="form-label">Catatan / Keterangan Rekening (Footer)</label>
            <textarea
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              rows={2}
              className="form-textarea"
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginBottom: '2rem' }}>
        <Link href="/penjualan/kwitansi" className="btn btn-secondary" style={{ width: '120px' }}>
          Batal
        </Link>
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px', justifyContent: 'center' }}
        >
          <Save size={16} />
          <span>{loading ? 'Menyimpan...' : 'Simpan Kwitansi'}</span>
        </button>
      </div>
    </form>
  );
}
