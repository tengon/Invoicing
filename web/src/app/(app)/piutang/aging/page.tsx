import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah } from '@/lib/format';
import { Clock, AlertTriangle } from 'lucide-react';

export default async function AgingPiutangPage() {
  // Ambil semua invoice yang belum lunas
  const unpaidInvoices = await db.invoice.findMany({
    where: { isPaid: false },
    include: {
      pelanggan: true,
    },
    orderBy: { tglJatuhTempo: 'asc' },
  });

  const now = new Date();

  // Kelompokkan per pelanggan
  interface CustomerAging {
    kode: string;
    nama: string;
    telepon: string | null;
    current: number;
    bucket30: number;
    bucket60: number;
    bucket90: number;
    bucketOver90: number;
    total: number;
    invoices: {
      id: number;
      noInvoice: string;
      tglInvoice: Date;
      tglJatuhTempo: Date;
      sisaPiutang: number;
      hariLewat: number;
    }[];
  }

  const map = new Map<string, CustomerAging>();

  for (const inv of unpaidInvoices) {
    const sisa = Math.max(0, Number(inv.total) - (Number(inv.akumBayar) + Number(inv.akumPotongan)));
    if (sisa <= 0) continue;

    const jatuhTempo = new Date(inv.tglJatuhTempo);
    const diffTime = now.getTime() - jatuhTempo.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (!map.has(inv.kodePelanggan)) {
      map.set(inv.kodePelanggan, {
        kode: inv.kodePelanggan,
        nama: inv.pelanggan.nama,
        telepon: inv.pelanggan.noTelp,
        current: 0,
        bucket30: 0,
        bucket60: 0,
        bucket90: 0,
        bucketOver90: 0,
        total: 0,
        invoices: [],
      });
    }

    const c = map.get(inv.kodePelanggan)!;
    c.total += sisa;
    c.invoices.push({
      id: inv.id,
      noInvoice: inv.noInvoice,
      tglInvoice: inv.tglInvoice,
      tglJatuhTempo: inv.tglJatuhTempo,
      sisaPiutang: sisa,
      hariLewat: Math.max(0, diffDays),
    });

    if (diffDays <= 0) {
      c.current += sisa;
    } else if (diffDays <= 30) {
      c.bucket30 += sisa;
    } else if (diffDays <= 60) {
      c.bucket60 += sisa;
    } else if (diffDays <= 90) {
      c.bucket90 += sisa;
    } else {
      c.bucketOver90 += sisa;
    }
  }

  const customerList = Array.from(map.values()).sort((a, b) => b.total - a.total);

  const grandTotal = customerList.reduce((acc, c) => acc + c.total, 0);
  const grandCurrent = customerList.reduce((acc, c) => acc + c.current, 0);
  const grand30 = customerList.reduce((acc, c) => acc + c.bucket30, 0);
  const grand60 = customerList.reduce((acc, c) => acc + c.bucket60, 0);
  const grand90 = customerList.reduce((acc, c) => acc + c.bucket90, 0);
  const grandOver90 = customerList.reduce((acc, c) => acc + c.bucketOver90, 0);

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Laporan Umur Piutang (Aging Schedule)</h1>
          <p className="page-desc">
            Analisis jatuh tempo piutang outstanding pelanggan per bracket (Belum Jatuh Tempo, 1-30, 31-60, 61-90, &gt;90 Hari)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link href="/piutang/pembayaran/baru" className="btn btn-primary">
            <span>Input Pelunasan Piutang</span>
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Piutang Berjalan</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
            {formatRupiah(grandTotal)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            {customerList.length} pelanggan menunggak
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Belum Jatuh Tempo (Current)</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success)', marginTop: '0.25rem' }}>
            {formatRupiah(grandCurrent)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {grandTotal > 0 ? ((grandCurrent / grandTotal) * 100).toFixed(1) : 0}% dari total
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: '#38bdf8' }}>1 - 30 Hari</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '0.25rem' }}>
            {formatRupiah(grand30)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {grandTotal > 0 ? ((grand30 / grandTotal) * 100).toFixed(1) : 0}% dari total
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ fontSize: '0.8rem', color: '#fbbf24' }}>31 - 60 Hari</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fbbf24', marginTop: '0.25rem' }}>
            {formatRupiah(grand60)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {grandTotal > 0 ? ((grand60 / grandTotal) * 100).toFixed(1) : 0}% dari total
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem', borderColor: grandOver90 > 0 ? 'var(--danger)' : undefined }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <AlertTriangle size={14} />
            <span>&gt; 90 Hari (Kritis)</span>
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--danger)', marginTop: '0.25rem' }}>
            {formatRupiah(grandOver90)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {grandTotal > 0 ? ((grandOver90 / grandTotal) * 100).toFixed(1) : 0}% dari total
          </div>
        </div>
      </div>

      {/* Aging Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Pelanggan</th>
              <th style={{ textAlign: 'right' }}>Total Piutang</th>
              <th style={{ textAlign: 'right' }}>Current (Rp)</th>
              <th style={{ textAlign: 'right' }}>1 - 30 Hari</th>
              <th style={{ textAlign: 'right' }}>31 - 60 Hari</th>
              <th style={{ textAlign: 'right' }}>61 - 90 Hari</th>
              <th style={{ textAlign: 'right' }}>&gt; 90 Hari</th>
              <th style={{ textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {customerList.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  <Clock size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
                  <div>Tidak ada piutang tertunggak! Semua invoice lunas.</div>
                </td>
              </tr>
            ) : (
              customerList.map((c) => (
                <tr key={c.kode}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{c.nama}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {c.kode} {c.telepon ? `• ${c.telepon}` : ''} • ({c.invoices.length} Faktur)
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {formatRupiah(c.total)}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    {c.current > 0 ? formatRupiah(c.current) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    {c.bucket30 > 0 ? formatRupiah(c.bucket30) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', color: c.bucket60 > 0 ? '#fbbf24' : undefined }}>
                    {c.bucket60 > 0 ? formatRupiah(c.bucket60) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', color: c.bucket90 > 0 ? '#f97316' : undefined }}>
                    {c.bucket90 > 0 ? formatRupiah(c.bucket90) : '-'}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: c.bucketOver90 > 0 ? 'var(--danger)' : undefined }}>
                    {c.bucketOver90 > 0 ? formatRupiah(c.bucketOver90) : '-'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <Link
                      href={`/piutang/kartu?pelanggan=${c.kode}`}
                      className="btn btn-secondary btn-sm"
                      title="Lihat Kartu Piutang"
                    >
                      Kartu
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {customerList.length > 0 && (
            <tfoot>
              <tr style={{ fontWeight: 800, background: 'var(--bg-card-hover)' }}>
                <td>TOTAL</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace', color: 'var(--accent-primary)' }}>
                  {formatRupiah(grandTotal)}
                </td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(grandCurrent)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(grand30)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(grand60)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(grand90)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace', color: 'var(--danger)' }}>
                  {formatRupiah(grandOver90)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
