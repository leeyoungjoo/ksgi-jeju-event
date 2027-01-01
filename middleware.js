import './assets/js/config.js';

/* SNS가 행사 주소의 미리보기를 요청할 때만, 행사 제목과 내용을 공유 정보(og)에 넣어 준다.
   일반 방문자와 문제가 생긴 경우에는 원래 페이지가 그대로 나간다. 대표 이미지는 바꾸지 않는다.
   주소 끝에 &share=1을 붙이면 브라우저에서도 결과를 확인할 수 있다. */
export const config = { matcher: '/event/event_detail.html' };

const ROBOT = /bot\b|crawl|spider|scrap|facebookexternalhit|facebot|whatsapp|yeti|preview/i;
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = iso => iso.split('-').map(Number).join('.');
const cut = (s, n) => [...s].length > n ? [...s].slice(0, n - 1).join('').trimEnd() + '…' : s;

export function describe(e) {
  const when = !e.start_date ? '' : !e.end_date || e.end_date === e.start_date ? day(e.start_date)
    : day(e.start_date) + ' ~ ' + day(e.end_date.slice(0, 4) === e.start_date.slice(0, 4) ? e.end_date.slice(5) : e.end_date);
  const body = e.body === '(사진)' ? '' : e.body;
  return cut([when, e.place, e.summary || body].filter(Boolean).join(' · ').replace(/\s+/g, ' ').trim(), 160);
}

export default async function middleware(request) {
  const url = new URL(request.url), id = url.searchParams.get('id') || '';
  if (!/^[\w-]{1,40}$/.test(id)) return;
  if (!url.searchParams.has('share') && !ROBOT.test(request.headers.get('user-agent') || '')) return;
  try {
    const signal = AbortSignal.timeout(4000), cookie = request.headers.get('cookie');
    const [page, doc] = await Promise.all([
      fetch(new URL(url.pathname, url), { signal, headers: cookie ? { cookie } : {} }),
      // 로그인 없이 읽으므로 Firestore 규칙에 따라 공개된 행사만 나온다
      fetch(`https://firestore.googleapis.com/v1/projects/${globalThis.KJ_CONFIG.firebase.projectId}/databases/(default)/documents/events/${id}`, { signal })
    ]);
    if (!page.ok || !doc.ok) return;
    const fields = (await doc.json()).fields, e = {};
    for (const k of ['title', 'start_date', 'end_date', 'place', 'summary', 'body']) e[k] = fields[k]?.stringValue || '';
    if (!e.title) return;
    const title = esc(`${e.title} | ${globalThis.KJ_CONFIG.siteName}`), text = esc(describe(e));
    const html = (await page.text())
      .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
      .replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + title)
      .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_, a) => a + text)
      .replace('<meta property="og:image"', () => `<meta property="og:url" content="${url.origin}${url.pathname}?id=${id}">\n<meta property="og:image"`);
    return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' } });
  } catch (x) { console.error(x); }
}
