'use client';

import { useState } from 'react';
import { importUploadedMdbAction, importLocalPathMdbAction, ImportSummaryItem } from './actions';
import { Database, Upload, CheckCircle2, AlertCircle, FolderOpen } from 'lucide-react';

interface Props {
  detectedFiles: { path: string; sizeMb: string }[];
}

export function ImporMdbClient({ detectedFiles }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<ImportSummaryItem[] | null>(null);
  const [customPath, setCustomPath] = useState(detectedFiles[0]?.path || '');
  const [clearExisting, setClearExisting] = useState(true);

  async function handleFileUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setSummary(null);
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      formData.set('clearExisting', String(clearExisting));
      const res = await importUploadedMdbAction(formData);
      if (!res.success) {
        setError(res.error || 'Gagal mengimpor file.');
      } else {
        setSummary(res.summary || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat mengimpor database.');
    } finally {
      setLoading(false);
    }
  }

  async function handleImportPath(pathToImport: string) {
    setError('');
    setSummary(null);
    setLoading(true);
    try {
      const res = await importLocalPathMdbAction(pathToImport, clearExisting);
      if (!res.success) {
        setError(res.error || 'Gagal mengimpor file.');
      } else {
        setSummary(res.summary || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat mengimpor database.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {error && (
        <div
          className="card"
          style={{
            padding: '1rem 1.25rem',
            borderColor: 'var(--danger)',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <AlertCircle size={20} />
          <div>{error}</div>
        </div>
      )}

      {summary && (
        <div className="card" style={{ borderColor: 'var(--success)' }}>
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)' }}>
            <CheckCircle2 size={18} />
            <h2 className="card-title">Konversi & Impor Database Access Berhasil!</h2>
          </div>
          <div className="card-body">
            {summary.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)' }}>
                Seluruh data di dalam file Access tersebut sudah pernah diimpor sebelumnya (tidak ada data baru yang ditambahkan).
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Modul Aplikasi</th>
                      <th>Tabel Sumber (.MDB)</th>
                      <th style={{ textAlign: 'right' }}>Jumlah Rekord Diimpor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.map((s, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 600 }}>{s.modul}</td>
                        <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{s.tabelMdb}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>{s.jumlah} data</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Opsi Mode Impor */}
      <div className="card" style={{ padding: '0.9rem 1.25rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', fontSize: '0.9rem' }}>
          <input
            type="checkbox"
            checked={clearExisting}
            onChange={(e) => setClearExisting(e.target.checked)}
            style={{ width: 16, height: 16 }}
          />
          <div>
            <strong>Bersihkan data lama sebelum impor (Direkomendasikan)</strong>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Menghapus data contoh atau transaksi sebelumnya agar isi aplikasi 100% sesuai dengan file Access yang diimpor.
            </div>
          </div>
        </label>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
        {/* Card 1: Pilih File dari Komputer */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Upload size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Pilih File Database Access (.MDB / .ACCDB)</h2>
          </div>
          <div className="card-body">
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Pilih file database lama (misalnya <code>invcdat2020.MDB</code>) dari komputer Anda untuk dikonversi ke database PostgreSQL lokal aplikasi ini.
            </p>
            <form onSubmit={handleFileUpload} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">File Database Microsoft Access</label>
                <input
                  type="file"
                  name="mdbFile"
                  accept=".mdb,.accdb"
                  className="form-input"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Database size={16} />
                <span>{loading ? 'Sedang Mengonversi & Mengimpor...' : 'Mulai Konversi & Impor File'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Card 2: Impor dari Path Lokal / File Terdeteksi */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FolderOpen size={18} style={{ color: 'var(--accent-primary)' }} />
            <h2 className="card-title">Impor Cepat dari Path Lokal</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Path Lengkap File .MDB di Komputer</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  className="form-input"
                  value={customPath}
                  onChange={(e) => setCustomPath(e.target.value)}
                  placeholder="Contoh: G:\krishand\invc\601\invcdat2020.MDB"
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={loading || !customPath}
                  onClick={() => handleImportPath(customPath)}
                >
                  {loading ? 'Memproses...' : 'Impor'}
                </button>
              </div>
            </div>

            {detectedFiles.length > 0 && (
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  File Database Access yang Terdeteksi Otomatis:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {detectedFiles.map((f) => (
                    <div
                      key={f.path}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.65rem 0.85rem',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <div style={{ fontFamily: 'monospace', fontSize: '0.825rem', fontWeight: 600 }}>{f.path}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Ukuran: {f.sizeMb} MB</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={loading}
                        onClick={() => handleImportPath(f.path)}
                      >
                        Impor Sekarang
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
