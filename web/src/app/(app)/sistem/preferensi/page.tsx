import { db } from '@/lib/db';
import { updatePreferensiAction } from './actions';
import { Settings, Save } from 'lucide-react';

export default async function PreferensiPage() {
  const pref = await db.preferensi.findFirst();

  async function handleAction(formData: FormData) {
    'use server';
    await updatePreferensiAction(formData);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Setup Preferensi Sistem</h1>
          <p className="page-desc">
            Atur default tarif PPN, aturan DPP Nilai Lain, judul faktur, dan catatan rekening pembayaran
          </p>
        </div>
      </div>

      <form action={handleAction} style={{ maxWidth: '850px' }}>
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <Settings size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Pengaturan Pajak & Tagihan</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="tarifPpn">Default Tarif PPN (%)</label>
              <input
                id="tarifPpn"
                name="tarifPpn"
                type="number"
                step="0.01"
                defaultValue={Number(pref?.tarifPpn || 12)}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="tarifPph22">Tarif PPh Pasal 22 (%)</label>
              <input
                id="tarifPph22"
                name="tarifPph22"
                type="number"
                step="0.01"
                defaultValue={Number(pref?.tarifPph22 || 0)}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ marginTop: '0.5rem', marginBottom: '1.25rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
              <input
                type="checkbox"
                name="pakaiDppNilaiLain"
                defaultChecked={pref?.pakaiDppNilaiLain ?? true}
              />
              <span>Gunakan perhitungan DPP Nilai Lain (Faktor 11/12 tarif 12%) secara otomatis</span>
            </label>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="judulInvoice">Judul Dokumen Invoice</label>
            <input
              id="judulInvoice"
              name="judulInvoice"
              type="text"
              defaultValue={pref?.judulInvoice || 'INVOICE'}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ketBayarInvoicePpn">Catatan Rekening Transfer Pembayaran</label>
            <textarea
              id="ketBayarInvoicePpn"
              name="ketBayarInvoicePpn"
              rows={3}
              defaultValue={pref?.ketBayarInvoicePpn || ''}
              placeholder="Misal: Pembayaran mohon ditransfer ke Rek BCA 123-456-7890 a/n PT Tengon Corp"
              className="form-textarea"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="footerKwitansiPpn">Catatan Footer Kwitansi</label>
            <textarea
              id="footerKwitansiPpn"
              name="footerKwitansiPpn"
              rows={2}
              defaultValue={pref?.footerKwitansiPpn || ''}
              className="form-textarea"
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary">
            <Save size={16} />
            <span>Simpan Preferensi</span>
          </button>
        </div>
      </form>
    </div>
  );
}
