import { db } from '@/lib/db';
import { updatePerusahaanAction } from './actions';
import { Building2, Save } from 'lucide-react';

export default async function PerusahaanPage() {
  const p = await db.perusahaan.findFirst();

  async function handleAction(formData: FormData) {
    'use server';
    await updatePerusahaanAction(formData);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Setup Identitas Perusahaan</h1>
          <p className="page-desc">
            Informasi identitas Pengusaha Kena Pajak (PKP), NPWP, dan kop surat dokumen
          </p>
        </div>
      </div>

      <form action={handleAction} style={{ maxWidth: '850px' }}>
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Building2 size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Profil & Legalitas Usaha</h2>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="namaPerusahaan">Nama Perusahaan / PKP *</label>
            <input
              id="namaPerusahaan"
              name="namaPerusahaan"
              type="text"
              required
              defaultValue={p?.namaPerusahaan || ''}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="alamat">Alamat Kantor</label>
            <textarea
              id="alamat"
              name="alamat"
              rows={2}
              defaultValue={p?.alamat || ''}
              className="form-textarea"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="kota">Kota</label>
              <input id="kota" name="kota" type="text" defaultValue={p?.kota || ''} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="kodePos">Kode Pos</label>
              <input id="kodePos" name="kodePos" type="text" defaultValue={p?.kodePos || ''} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="noTelp">Telepon</label>
              <input id="noTelp" name="noTelp" type="text" defaultValue={p?.noTelp || ''} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" defaultValue={p?.email || ''} className="form-input" />
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1.25rem' }}>Identitas Perpajakan (DJP)</h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="npwp">NPWP (15 atau 16 Digit)</label>
              <input id="npwp" name="npwp" type="text" defaultValue={p?.npwp || ''} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="nitku">NITKU (22 Digit)</label>
              <input id="nitku" name="nitku" type="text" defaultValue={p?.nitku || ''} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="kpp">KPP Terdaftar</label>
              <input id="kpp" name="kpp" type="text" defaultValue={p?.kpp || ''} className="form-input" />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary">
            <Save size={16} />
            <span>Simpan Identitas Perusahaan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
