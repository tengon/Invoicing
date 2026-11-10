import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { db } from './db';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'krishand_invoicing_default_secret_key_change_in_production'
);

export const COOKIE_NAME = 'krishand_session';

export interface UserSession {
  id: number;
  username: string;
  nama: string;
  isAdmin: boolean;
}

export async function createSessionToken(payload: UserSession): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifySessionToken(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      id: Number(payload.id),
      username: String(payload.username),
      nama: String(payload.nama),
      isAdmin: Boolean(payload.isAdmin),
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifySessionToken(token);
}

export async function checkUserPermission(
  userId: number,
  taskKode: string,
  action: 'open' | 'insert' | 'update' | 'delete'
): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      permissions: {
        where: { taskKode },
      },
    },
  });

  if (!user || !user.aktif) return false;
  if (user.isAdmin) return true;

  const perm = user.permissions[0];
  if (!perm) return false;

  switch (action) {
    case 'open':
      return perm.canOpen;
    case 'insert':
      return perm.canInsert;
    case 'update':
      return perm.canUpdate;
    case 'delete':
      return perm.canDelete;
    default:
      return false;
  }
}
