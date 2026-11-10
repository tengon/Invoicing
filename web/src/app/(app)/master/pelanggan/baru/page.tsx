import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { savePelangganAction } from '../actions';
import { ArrowLeft, Save, Building, FileText, CreditCard } from 'lucide-react';

export default async function TambahPelangganPage() {
  const tops = await db.top.findMany({ orderBy: { kode: 'asc' } });
  const kodeTrans = await db.kodeTransaksiFp.findMany({ orderBy: { kode: 'asc' } });

  async function handleSubmit(formData: FormData) {
    'use server';
    const res = await savePelangganAction(formData);
    if (res.success) {
      redirect('/master/pelanggan');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/master/pelanggan" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Tambah Pelanggan Baru</h1>
            <p className="page-desc">Lengkapi profil pelanggan dan identitas Faktur Pajak</p>
          </div>
        </div>
      </div>

      <form action={handleSubmit} style={{ maxWidth: '900px' }}>
        {/* Card Identitas Usaha */}
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Building size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Informasi Umum Pelanggan</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="kode">Kode Pelanggan *</label>
              <input
                id="kode"
                name="kode"
                type="text"
                required
                placeholder="Misal: CUST-001"
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="nama">Nama Pelanggan *</label>
              <input
                id="nama"
                name="nama"
                type="text"
                required
                placeholder="Misal: PT Maju Bersama Sejahtera"
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="alamat">Alamat Lengkap</label>
            <textarea
              id="alamat"
              name="alamat"
              rows={2}
              placeholder="Alamat kantor atau operasional"
              className="form-textarea"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="noTelp">No. Telepon / Fax</label>
              <input id="noTelp" name="noTelp" type="text" placeholder="021-..." className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" placeholder="finance@perusahaan.com" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="contactPerson">Contact Person (PIC)</label>
              <input id="contactPerson" name="contactPerson" type="text" placeholder="Nama Bagian Keuangan" className="form-input" />
            </div>
          </div>
        </div>

        {/* Card Perpajakan PPN */}
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <FileText size={18} style={{ color: 'var(--accent-success)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Data Perpajakan & Faktur Pajak</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="npwp">NPWP (15 atau 16 Digit)</label>
              <input id="npwp" name="npwp" type="text" placeholder="01.234.567.8-012.000" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="nitku">NITKU (22 Digit Coretax)</label>
              <input id="nitku" name="nitku" type="text" placeholder="0123456780120000000000" className="form-input" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="namaWp">Nama Wajib Pajak (FP)</label>
              <input id="namaWp" name="namaWp" type="text" placeholder="Sesuai SPPKP (kosongkan jika sama dengan nama)" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="kodeTransaksiFp">Kode Transaksi Faktur Pajak</label>
              <select id="kodeTransaksiFp" name="kodeTransaksiFp" className="form-select" defaultValue="01">
                {kodeTrans.map((kt) => (
                  <option key={kt.kode} value={kt.kode}>
                    {kt.kode} - {kt.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="alamatWp">Alamat Wajib Pajak (FP)</label>
            <textarea id="alamatWp" name="alamatWp" rows={2} placeholder="Sesuai NPWP (kosongkan jika sama dengan alamat kantor)" className="form-textarea" />
          </div>
        </div>

        {/* Card Kredit & Piutang */}
        <div className="card" style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <CreditCard size={18} style={{ color: 'var(--accent-warning)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Ketentuan Pembayaran & Kredit</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="kodeTop">Term of Payment (TOP)</label>
              <select id="kodeTop" name="kodeTop" className="form-select">
                <option value="">Pilih Syarat Bayar...</option>
                {tops.map((t) => (
                  <option key={t.kode} value={t.kode}>
                    {t.nama} ({t.jumlahHari} Hari)
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="maxPiutang">Batas Maksimal Piutang (Rp)</label>
              <input id="maxPiutang" name="maxPiutang" type="number" defaultValue="0" min="0" step="1000" className="form-input" />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <Link href="/master/pelanggan" className="btn btn-secondary">
            Batal
          </Link>
          <button type="submit" className="btn btn-primary">
            <Save size={16} />
            <span>Simpan Pelanggan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
