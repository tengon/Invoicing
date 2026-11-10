import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const perusahaan = await db.perusahaan.findFirst();

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <Navbar
          user={{
            nama: user.nama,
            username: user.username,
            isAdmin: user.isAdmin,
          }}
          perusahaanNama={perusahaan?.namaPerusahaan}
        />
        <main className="page-wrapper">{children}</main>
      </div>
    </div>
  );
}
