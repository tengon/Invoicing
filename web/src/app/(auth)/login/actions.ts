'use server';

import { cookies } from 'next/headers';
import * as bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { createSessionToken, COOKIE_NAME } from '@/lib/auth';

export async function loginAction(formData: FormData) {
  const username = String(formData.get('username') || '').trim();
  const password = String(formData.get('password') || '').trim();

  if (!username || !password) {
    return { success: false, error: 'Username dan password wajib diisi.' };
  }

  const user = await db.user.findUnique({
    where: { username },
  });

  if (!user || !user.aktif) {
    return { success: false, error: 'Username atau password tidak sesuai.' };
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return { success: false, error: 'Username atau password tidak sesuai.' };
  }

  // Update last login
  await db.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() },
  });

  const token = await createSessionToken({
    id: user.id,
    username: user.username,
    nama: user.nama,
    isAdmin: user.isAdmin,
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 hari
    path: '/',
  });

  return { success: true };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  return { success: true };
}
