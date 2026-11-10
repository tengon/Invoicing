'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function updatePreferensiAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) throw new Error('Unauthorized');

  const tarifPpn = Number(formData.get('tarifPpn') || 12);
  const pakaiDppNilaiLain = formData.get('pakaiDppNilaiLain') === 'on';
  const tarifPph22 = Number(formData.get('tarifPph22') || 0);
  const judulInvoice = String(formData.get('judulInvoice') || 'INVOICE').trim();
  const ketBayarInvoicePpn = String(formData.get('ketBayarInvoicePpn') || '').trim();
  const footerKwitansiPpn = String(formData.get('footerKwitansiPpn') || '').trim();

  await db.preferensi.upsert({
    where: { id: 1 },
    update: {
      tarifPpn,
      pakaiDppNilaiLain,
      tarifPph22,
      judulInvoice,
      ketBayarInvoicePpn,
      footerKwitansiPpn,
      updatedBy: user.username,
    },
    create: {
      id: 1,
      tarifPpn,
      pakaiDppNilaiLain,
      tarifPph22,
      judulInvoice,
      ketBayarInvoicePpn,
      footerKwitansiPpn,
      updatedBy: user.username,
    },
  });

  revalidatePath('/sistem/preferensi');
  return { success: true };
}
