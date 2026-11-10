import Link from 'next/link';
import { redirect } from 'next/navigation';
import { saveBarangAction } from '../actions';
import { ArrowLeft, Save, Package, DollarSign } from 'lucide-react';

export default function TambahBarangPage() {
  async function handleSubmit(formData: FormData) {
    'use server';
    const res = await saveBarangAction(formData);
    if (res.success) {
      redirect('/master/barang');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/master/barang" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Tambah Barang / Jasa</h1>
            <p className="page-desc">Daftarkan item produk, satuan, dan harga jual</p>
          </div>
        </div>
      </div>

      <form action={handleSubmit} style={{ maxWidth: '800px' }}>
        {/* Card Identitas Item */}
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Package size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Informasi Produk</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="kode">Kode Barang *</label>
              <input id="kode" name="kode" type="text" required placeholder="Misal: BRG-001" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="satuan">Satuan Satuan *</label>
              <input id="satuan" name="satuan" type="text" required defaultValue="PCS" placeholder="PCS, UNIT, DUS, SET" className="form-input" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="nama">Nama Barang / Jasa *</label>
            <input id="nama" name="nama" type="text" required placeholder="Nama lengkap item yang tercetak pada invoice" className="form-input" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="keterangan">Keterangan / Spesifikasi</label>
            <textarea id="keterangan" name="keterangan" rows={2} placeholder="Deskripsi atau spesifikasi tambahan" className="form-textarea" />
          </div>

          <div style={{ display: 'flex', gap: '2rem', marginTop: '0.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
              <input type="checkbox" name="isInventory" defaultChecked />
              <span>Kelola Stok Fisik (Inventory)</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
              <input type="checkbox" name="isJasa" />
              <span>Item berupa Jasa / Non-Fisik</span>
            </label>
          </div>
        </div>

        {/* Card Harga & Pajak */}
        <div className="card" style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <DollarSign size={18} style={{ color: 'var(--accent-success)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Harga Jual & Kode Pajak</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="hargaJual1">Harga Jual Utama (Rp) *</label>
              <input id="hargaJual1" name="hargaJual1" type="number" required defaultValue="0" min="0" step="100" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="hargaJual2">Harga Jual Tingkat 2 (Rp)</label>
              <input id="hargaJual2" name="hargaJual2" type="number" defaultValue="0" min="0" step="100" className="form-input" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="kodeBarangPajak">Kode Barang Pajak (e-Faktur)</label>
            <input id="kodeBarangPajak" name="kodeBarangPajak" type="text" placeholder="Opsional, misal kode HS atau kode DJP" className="form-input" />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <Link href="/master/barang" className="btn btn-secondary">
            Batal
          </Link>
          <button type="submit" className="btn btn-primary">
            <Save size={16} />
            <span>Simpan Barang</span>
          </button>
        </div>
      </form>
    </div>
  );
}
