import Link from 'next/link';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import { NotaKreditCreateForm } from './NotaKreditCreateForm';

export default async function BaruNotaKreditPage() {
  const [customers, invoices] = await Promise.all([
    db.pelanggan.findMany({ where: { aktif: true }, select: { kode: true, nama: true }, orderBy: { kode: 'asc' } }),
    db.invoice.findMany({ select: { id: true, noInvoice: true, kodePelanggan: true }, orderBy: { tglInvoice: 'desc' } }),
  ]);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link href="/penjualan/nota-kredit" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="page-title">Buat Nota Kredit Baru</h1>
            <p className="page-desc">Catat potongan piutang atau klaim pelanggan</p>
          </div>
        </div>
      </div>

      <NotaKreditCreateForm customers={customers} invoices={invoices} />
    </div>
  );
}

