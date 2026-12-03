import 'server-only';
import { cookies } from 'next/headers';
import { isValidAdminSessionToken } from '@/lib/auth/admin-session';
import { ADMIN_SESSION_COOKIE } from '@/lib/utils/constants';

export async function hasAdminSession() {
  return isValidAdminSessionToken(cookies().get(ADMIN_SESSION_COOKIE)?.value);
}
