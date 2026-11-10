'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function updatePerusahaanAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) throw new Error('Unauthorized');

  const namaPerusahaan = String(formData.get('namaPerusahaan') || '').trim();
  const alamat = String(formData.get('alamat') || '').trim();
  const kota = String(formData.get('kota') || '').trim();
  const kodePos = String(formData.get('kodePos') || '').trim();
  const noTelp = String(formData.get('noTelp') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const namaPkp = String(formData.get('namaPkp') || '').trim();
  const npwp = String(formData.get('npwp') || '').trim();
  const nitku = String(formData.get('nitku') || '').trim();
  const nppkp = String(formData.get('nppkp') || '').trim();
  const kpp = String(formData.get('kpp') || '').trim();
  const jenisUsaha = String(formData.get('jenisUsaha') || '').trim();

  await db.perusahaan.upsert({
    where: { id: 1 },
    update: {
      namaPerusahaan,
      alamat,
      kota,
      kodePos,
      noTelp,
      email,
      namaPkp: namaPkp || namaPerusahaan,
      npwp,
      nitku,
      nppkp,
      kpp,
      jenisUsaha,
      updatedBy: user.username,
    },
    create: {
      id: 1,
      namaPerusahaan,
      alamat,
      kota,
      kodePos,
      noTelp,
      email,
      namaPkp: namaPkp || namaPerusahaan,
      npwp,
      nitku,
      nppkp,
      kpp,
      jenisUsaha,
      updatedBy: user.username,
    },
  });

  revalidatePath('/sistem/perusahaan');
  revalidatePath('/dashboard');
  return { success: true };
}
