import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/server/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = verifyAdminRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Требуется авторизация администратора' }, { status: 401 });
  }
  return NextResponse.json({ user });
}
