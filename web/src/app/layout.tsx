import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Invoicing System and Marketing',
  description: 'Aplikasi Invoicing, Piutang, Hutang, Inventori & Pajak PPN',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
