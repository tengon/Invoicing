'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Truck,
  FileText,
  Receipt,
  FileCheck2,
  Undo2,
  FileMinus2,
  Wallet,
  FileSpreadsheet,
  Clock,
  Package,
  Boxes,
  ArrowLeftRight,
  Calculator,
  Building2,
  Users,
  Briefcase,
  Settings,
  Shield,
  Hash,
  History,
  Database,
} from 'lucide-react';

interface MenuItem {
  title: string;
  href: string;
  icon: React.ElementType;
}

interface MenuGroup {
  group: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    group: 'Utama',
    items: [{ title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    group: 'Penjualan',
    items: [
      { title: 'Sales Order', href: '/penjualan/sales-order', icon: ShoppingCart },
      { title: 'Surat Jalan', href: '/penjualan/surat-jalan', icon: Truck },
      { title: 'Invoice Penjualan', href: '/penjualan/invoice', icon: FileText },
      { title: 'Kwitansi', href: '/penjualan/kwitansi', icon: Receipt },
      { title: 'Cek History Harga', href: '/penjualan/history-harga', icon: History },
      { title: 'Faktur Pajak', href: '/penjualan/faktur-pajak', icon: FileCheck2 },
      { title: 'Retur Penjualan', href: '/penjualan/retur', icon: Undo2 },
      { title: 'Nota Kredit', href: '/penjualan/nota-kredit', icon: FileMinus2 },
    ],
  },
  {
    group: 'Piutang',
    items: [
      { title: 'Pembayaran Piutang', href: '/piutang/pembayaran', icon: Wallet },
      { title: 'Kartu Piutang', href: '/piutang/kartu', icon: FileSpreadsheet },
      { title: 'Aging Piutang', href: '/piutang/aging', icon: Clock },
    ],
  },
  {
    group: 'Pembelian & Hutang',
    items: [
      { title: 'Purchase Order', href: '/pembelian/po', icon: ShoppingCart },
      { title: 'Bukti Terima (BTB)', href: '/pembelian/btb', icon: Truck },
      { title: 'Invoice Pembelian', href: '/pembelian/invoice-beli', icon: FileText },
      { title: 'Pembayaran Hutang', href: '/pembelian/pembayaran', icon: Wallet },
      { title: 'Kartu Hutang', href: '/pembelian/kartu', icon: FileSpreadsheet },
    ],
  },
  {
    group: 'Inventori',
    items: [
      { title: 'Posisi Stok & Valuasi', href: '/inventori', icon: Package },
      { title: 'Kartu Stok', href: '/inventori/kartu-stok', icon: Boxes },
      { title: 'Penyesuaian Stok', href: '/inventori/penyesuaian', icon: Package },
      { title: 'Transfer Gudang', href: '/inventori/transfer', icon: ArrowLeftRight },
    ],
  },
  {
    group: 'Perpajakan PPN',
    items: [
      { title: 'SPT Masa 1111', href: '/pajak/spt-1111', icon: Calculator },
      { title: 'Surat Setoran (SSP)', href: '/pajak/ssp', icon: FileText },
      { title: 'Faktur Masukan', href: '/pajak/faktur-masukan', icon: FileCheck2 },
      { title: 'Ekspor e-Faktur', href: '/pajak/efaktur', icon: FileSpreadsheet },
    ],
  },
  {
    group: 'Data Master',
    items: [
      { title: 'Pelanggan', href: '/master/pelanggan', icon: Users },
      { title: 'Supplier', href: '/master/supplier', icon: Briefcase },
      { title: 'Barang & Jasa', href: '/master/barang', icon: Package },
      { title: 'Gudang', href: '/master/gudang', icon: Building2 },
      { title: 'Nomor Seri FP', href: '/master/nsfp', icon: Hash },
    ],
  },
  {
    group: 'Sistem',
    items: [
      { title: 'Perusahaan', href: '/sistem/perusahaan', icon: Building2 },
      { title: 'Preferensi', href: '/sistem/preferensi', icon: Settings },
      { title: 'Format No Bukti', href: '/sistem/format-bukti', icon: Hash },
      { title: 'User & Hak Akses', href: '/sistem/user', icon: Shield },
      { title: 'Impor Database Access', href: '/sistem/impor-mdb', icon: Database },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="sidebar"
      style={{
        width: '260px',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflowY: 'auto',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <img
          src="/invoice_icon.png"
          alt="Invoicing System and Marketing"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-md)',
            objectFit: 'contain',
            flexShrink: 0,
          }}
        />
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.01em' }}>
            Invoicing System and Marketing
          </div>
          <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
            v6.0 Desktop Edition
          </div>
        </div>
      </div>

      <nav style={{ padding: '1rem 0.75rem', flex: 1 }}>
        {menuGroups.map((group) => (
          <div key={group.group} style={{ marginBottom: '1.25rem' }}>
            <div
              style={{
                fontSize: '0.675rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-muted)',
                fontWeight: 700,
                padding: '0 0.75rem 0.4rem',
              }}
            >
              {group.group}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.85rem',
                      fontWeight: isActive ? 600 : 500,
                      color: isActive ? '#fff' : 'var(--text-secondary)',
                      background: isActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                      border: isActive ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <Icon size={17} style={{ color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
