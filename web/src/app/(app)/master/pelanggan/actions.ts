'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function savePelangganAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  const kode = String(formData.get('kode') || '').trim().toUpperCase();
  const nama = String(formData.get('nama') || '').trim();
  const alamat = String(formData.get('alamat') || '').trim();
  const noTelp = String(formData.get('noTelp') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const contactPerson = String(formData.get('contactPerson') || '').trim();
  const namaWp = String(formData.get('namaWp') || '').trim();
  const alamatWp = String(formData.get('alamatWp') || '').trim();
  const npwp = String(formData.get('npwp') || '').trim();
  const nitku = String(formData.get('nitku') || '').trim();
  const kodeTransaksiFp = String(formData.get('kodeTransaksiFp') || '01');
  const kodeTop = String(formData.get('kodeTop') || '') || null;
  const maxPiutang = Number(formData.get('maxPiutang') || 0);

  if (!kode || !nama) {
    return { success: false, error: 'Kode Pelanggan dan Nama Pelanggan wajib diisi.' };
  }

  try {
    await db.pelanggan.upsert({
      where: { kode },
      update: {
        nama,
        alamat,
        noTelp,
        email,
        contactPerson,
        namaWp: namaWp || nama,
        alamatWp: alamatWp || alamat,
        npwp,
        nitku,
        kodeTransaksiFp,
        kodeTop,
        maxPiutang,
        updatedBy: user.username,
      },
      create: {
        kode,
        nama,
        alamat,
        noTelp,
        email,
        contactPerson,
        namaWp: namaWp || nama,
        alamatWp: alamatWp || alamat,
        npwp,
        nitku,
        kodeTransaksiFp,
        kodeTop,
        maxPiutang,
        createdBy: user.username,
      },
    });

    revalidatePath('/master/pelanggan');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan data pelanggan.';
    return { success: false, error: message };
  }
}

export async function deletePelangganAction(kode: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  try {
    await db.pelanggan.delete({
      where: { kode },
    });
    revalidatePath('/master/pelanggan');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Pelanggan tidak dapat dihapus karena sudah memiliki riwayat transaksi.';
    return { success: false, error: message };
  }
}
