import Link from 'next/link';
import { db } from '@/lib/db';
import { formatRupiah, formatDate } from '@/lib/format';
import {
  TrendingUp,
  CreditCard,
  FileCheck2,
  Package,
  PlusCircle,
  ArrowUpRight,
  Truck,
  FileText,
} from 'lucide-react';

export default async function DashboardPage() {
  // Hitung metrik ringkasan
  const totalInvoice = await db.invoice.count();
  const totalPelanggan = await db.pelanggan.count();
  const totalItem = await db.item.count();
  const totalFakturPajak = await db.fakturPajak.count();

  // Piutang belum lunas
  const unpaidInvoices = await db.invoice.findMany({
    where: { isPaid: false },
    select: { total: true, akumBayar: true },
  });

  const totalPiutang = unpaidInvoices.reduce((acc, inv) => {
    return acc + (Number(inv.total) - Number(inv.akumBayar));
  }, 0);

  // Ambil transaksi invoice terbaru
  const recentInvoices = await db.invoice.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { pelanggan: true },
  });

  // Ambil surat jalan terbaru
  const recentSJ = await db.suratJalan.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { pelanggan: true, gudang: true },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Operasional</h1>
          <p className="page-desc">
            Ringkasan transaksi penagihan, piutang dagang, dan kepatuhan faktur pajak
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link href="/penjualan/invoice/baru" className="btn btn-primary">
            <PlusCircle size={16} />
            <span>Buat Invoice</span>
          </Link>
          <Link href="/penjualan/surat-jalan/baru" className="btn btn-secondary">
            <Truck size={16} />
            <span>Buat Surat Jalan</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-kpi">
        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-title">Total Piutang Berjalan</span>
            <span style={{ color: 'var(--accent-warning)' }}><CreditCard size={18} /></span>
          </div>
          <div className="kpi-value">{formatRupiah(totalPiutang)}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Dari {unpaidInvoices.length} tagihan belum lunas
          </div>
        </div>

        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-title">Faktur Penjualan</span>
            <span style={{ color: 'var(--accent-primary)' }}><TrendingUp size={18} /></span>
          </div>
          <div className="kpi-value">{totalInvoice}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Total invoice diterbitkan
          </div>
        </div>

        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-title">Faktur Pajak Keluaran</span>
            <span style={{ color: 'var(--accent-success)' }}><FileCheck2 size={18} /></span>
          </div>
          <div className="kpi-value">{totalFakturPajak}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Siap ekspor ke e-Faktur
          </div>
        </div>

        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-title">Master Data Aktif</span>
            <span style={{ color: 'var(--accent-info)' }}><Package size={18} /></span>
          </div>
          <div className="kpi-value">{totalPelanggan} / {totalItem}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Pelanggan / Barang terdaftar
          </div>
        </div>
      </div>

      {/* Grid Recent Transactions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
        {/* Recent Invoices */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={18} style={{ color: 'var(--accent-primary)' }} />
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Invoice Terbaru</h2>
            </div>
            <Link href="/penjualan/invoice" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <span>Lihat Semua</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No. Invoice</th>
                  <th>Tanggal</th>
                  <th>Pelanggan</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      Belum ada transaksi invoice. Klik tombol &ldquo;Buat Invoice&rdquo; untuk memulai.
                    </td>
                  </tr>
                ) : (
                  recentInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                        <Link href={`/penjualan/invoice/${inv.id}`} style={{ color: 'var(--accent-primary)' }}>
                          {inv.noInvoice}
                        </Link>
                      </td>
                      <td>{formatDate(inv.tglInvoice)}</td>
                      <td>{inv.pelanggan.nama}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                        {formatRupiah(Number(inv.total))}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {inv.isPaid ? (
                          <span className="badge badge-success">Lunas</span>
                        ) : (
                          <span className="badge badge-warning">Belum Lunas</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Surat Jalan */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={18} style={{ color: 'var(--accent-info)' }} />
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Surat Jalan Pengiriman</h2>
            </div>
            <Link href="/penjualan/surat-jalan" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <span>Lihat Semua</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>No. Surat Jalan</th>
                  <th>Tanggal</th>
                  <th>Pelanggan</th>
                  <th>Gudang</th>
                  <th style={{ textAlign: 'center' }}>Status Tagih</th>
                </tr>
              </thead>
              <tbody>
                {recentSJ.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      Belum ada surat jalan pengiriman.
                    </td>
                  </tr>
                ) : (
                  recentSJ.map((sj) => (
                    <tr key={sj.id}>
                      <td style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                        <Link href={`/penjualan/surat-jalan/${sj.id}`} style={{ color: 'var(--accent-primary)' }}>
                          {sj.noSj}
                        </Link>
                      </td>
                      <td>{formatDate(sj.tglSj)}</td>
                      <td>{sj.pelanggan.nama}</td>
                      <td>{sj.gudang.nama}</td>
                      <td style={{ textAlign: 'center' }}>
                        {sj.invoiceId ? (
                          <span className="badge badge-success">Sudah Ditagih</span>
                        ) : (
                          <span className="badge badge-info">Siap Ditagih</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
