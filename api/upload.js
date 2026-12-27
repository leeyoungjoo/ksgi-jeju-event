import { handleUpload } from '@vercel/blob/client';
import { isAdmin } from './_admin.js';

/* 관리자에게만 업로드 허가증을 발급. 파일은 브라우저에서 저장소로 바로 전송된다. */
export async function POST(request) {
  try {
    const result = await handleUpload({
      body: await request.json(), request,
      onBeforeGenerateToken: async (pathname, token) => {
        if (!(await isAdmin(token))) throw new Error('관리자 권한이 필요합니다.');
        if (!/^media\/\d{4}-\d{2}\/[\w-]+\.[a-z0-9]+$/.test(pathname)) throw new Error('잘못된 파일 경로입니다.');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'],
          maximumSizeInBytes: globalThis.KJ_CONFIG.maxVideoMB * 1048576,
          cacheControlMaxAge: 31536000
        };
      }
    });
    return Response.json(result);
  } catch (e) {
    console.error(e);
    return Response.json({ error: '업로드할 수 없습니다.' }, { status: 400 });
  }
}
