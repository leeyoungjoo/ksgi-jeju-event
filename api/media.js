import { del } from '@vercel/blob';
import { isAdmin } from './_admin.js';

/* 행사에서 뺀 파일 삭제 (관리자 전용) */
export async function POST(request) {
  if (!(await isAdmin((request.headers.get('authorization') || '').replace(/^Bearer /, '')))) return Response.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  let urls;
  try { ({ urls } = await request.json()); } catch { urls = null; }
  if (!Array.isArray(urls) || !urls.length || urls.length > 50 || !urls.every(u => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/media\//.test(u))) return Response.json({ error: '잘못된 요청입니다.' }, { status: 400 });
  try { await del(urls); return Response.json({ ok: true }); }
  catch (e) { console.error(e); return Response.json({ error: '파일을 지우지 못했습니다.' }, { status: 500 }); }
}
