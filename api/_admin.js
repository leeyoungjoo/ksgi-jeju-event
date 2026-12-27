import '../assets/js/config.js';

/* Firebase 로그인 토큰이 관리자 것인지 확인. 토큰 검증은 Firestore가 하고, 규칙상 본인의 admins 문서만 읽을 수 있다. */
export async function isAdmin(token) {
  const project = globalThis.KJ_CONFIG.firebase.projectId;
  if (!project || !/^[\w-]+\.[\w-]+\.[\w-]*$/.test(token || '')) return false;
  let uid;
  try { uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).user_id; } catch { return false; }
  if (!/^[A-Za-z0-9]{1,128}$/.test(uid || '')) return false;
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/admins/${uid}`, { headers: { authorization: 'Bearer ' + token } });
  return res.status === 200;
}
