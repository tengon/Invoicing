'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function saveBarangAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  const kode = String(formData.get('kode') || '').trim().toUpperCase();
  const nama = String(formData.get('nama') || '').trim();
  const satuan = String(formData.get('satuan') || 'PCS').trim().toUpperCase();
  const hargaJual1 = Number(formData.get('hargaJual1') || 0);
  const hargaJual2 = Number(formData.get('hargaJual2') || 0);
  const isInventory = formData.get('isInventory') === 'on';
  const isJasa = formData.get('isJasa') === 'on';
  const kodeBarangPajak = String(formData.get('kodeBarangPajak') || '').trim();
  const keterangan = String(formData.get('keterangan') || '').trim();

  if (!kode || !nama) {
    return { success: false, error: 'Kode Barang dan Nama Barang wajib diisi.' };
  }

  try {
    await db.item.upsert({
      where: { kode },
      update: {
        nama,
        satuan,
        hargaJual1,
        hargaJual2,
        isInventory,
        isJasa,
        kodeBarangPajak: kodeBarangPajak || null,
        keterangan: keterangan || null,
        updatedBy: user.username,
      },
      create: {
        kode,
        nama,
        satuan,
        hargaJual1,
        hargaJual2,
        isInventory,
        isJasa,
        kodeBarangPajak: kodeBarangPajak || null,
        keterangan: keterangan || null,
        createdBy: user.username,
      },
    });

    revalidatePath('/master/barang');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan barang.';
    return { success: false, error: message };
  }
}

export async function deleteBarangAction(kode: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Unauthorized');

  try {
    await db.item.delete({
      where: { kode },
    });
    revalidatePath('/master/barang');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Barang tidak dapat dihapus karena sudah memiliki riwayat mutasi/transaksi.';
    return { success: false, error: message };
  }
}
