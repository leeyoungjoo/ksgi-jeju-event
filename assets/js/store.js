/* 데이터 저장소. Firebase가 설정되면 DB를, 아니면 이 브라우저(체험 모드)를 사용합니다. */
(function () {
  const C = window.KJ_CONFIG;
  const KEYWORDS = ['평화', '문화', '교육', '나눔'];
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const mediaRefs = ev => ev ? [ev.poster, ...(ev.videos || []).filter(v => v.type === 'file').map(v => v.ref)].filter(Boolean) : [];
  const MSG_PW = '비밀번호가 맞지 않습니다.';

  /* 처음 들어갈 실제 행사와 이용안내 */
  const basicEvent = () => ({ title: '변혁의 첫걸음 - 인권교육의 힘 展', keywords: ['평화', '교육'], start_date: '2026-11-20', end_date: '2026-12-05', time_text: '오전 11시 ~ 오후 5시 (11월 21·24·25·28일, 12월 1일은 오후 9시까지)', place: '서제주희망문화회관 3층 전시실', address: '제주시 월광로 59', target: '', fee: '무료', contact: '', poster: '', videos: [], published: true,
            summary: '세계인권선언부터 각국의 인권교육 사례까지 15개 패널로 살펴본 순회 전시입니다.',
            body: '1948년 세계인권선언 채택을 비롯한 인권 보호의 발자취를 돌아보고, 튀르키예·포르투갈·부르키나파소·페루의 인권교육 실천 사례를 15개 패널로 소개했습니다.\n\n정부와 시민사회의 역할을 짚고, 개인이 일상에서 실천할 수 있는 방법도 함께 제안했습니다.\n\n이 전시는 유엔 인권교육훈련선언 채택 5주년을 기념해 제작되어 2017년 스위스 제네바 유엔 유럽본부에서 처음 공개된 순회 전시입니다. 제주4·3의 아픔을 간직한 제주에서 평화와 인권의 가치를 지역사회와 나누고자 마련했습니다.' });
  const basicFaqs = () => [
      ['행사 참여', '행사 일정은 어디에서 확인하나요?', '행사안내 메뉴에서 예정된 행사와 지난 행사를 모두 볼 수 있습니다.\n평화·문화·교육·나눔 키워드를 누르면 원하는 분야만 모아 볼 수 있습니다.'],
      ['행사 참여', '참가 대상과 참가비는 어떻게 되나요?', "행사마다 다릅니다. 행사 상세 화면의 '대상'과 '참가비' 항목을 확인해 주세요.\n표시되지 않은 내용은 064-758-7480으로 문의해 주세요."],
      ['방문·교통', '한국SGI 제주는 어디에 있나요?', '제주특별자치도 제주시 임항로 258 (건입동)입니다.\nSGI > 오시는길 메뉴에서 지도와 길찾기를 이용할 수 있습니다. 행사 장소는 행사마다 다를 수 있으니 상세 화면을 꼭 확인해 주세요.'],
      ['방문·교통', '주차할 수 있나요?', '주차 가능 여부는 행사 장소와 규모에 따라 달라집니다. 방문 전에 064-758-7480으로 확인해 주세요.'],
      ['커뮤니티', '행사후기는 누구나 쓸 수 있나요?', '네. 회원가입 없이 별명과 비밀번호만 입력하면 글을 남길 수 있습니다.\n비밀번호는 글을 고치거나 지울 때 필요하니 꼭 기억해 주세요.'],
      ['커뮤니티', '후기에 동영상을 올릴 수 있나요?', '유튜브나 비메오에 올린 영상의 주소를 글쓰기 화면에 붙여 넣으면 후기에서 바로 재생됩니다.']
  ].map(([category, title, body], i) => ({ category, title, body, sort_order: (i + 1) * 10 }));

  /* ───────── 실제 운영: Firebase(글) + Vercel Blob(파일) ───────── */
  function remote() {
    const F = window.KJFirebase, app = F.initializeApp(C.firebase), db = F.getFirestore(app);
    const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
    const FAIL = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    const denied = e => e && e.code === 'permission-denied';
    const guard = async (p, msg) => { try { return await p; } catch (e) { console.error(e); throw new Error(denied(e) && msg ? msg : FAIL); } };
    const ref = (c, id) => id ? F.doc(db, c, id) : F.doc(F.collection(db, c));
    const row = d => { const v = d.data(); return { ...v, id: d.id, created_at: v.created_at ? v.created_at.toDate().toISOString() : new Date().toISOString() }; };
    // 없는 글과 볼 수 없는 글(비공개)은 똑같이 '없음'으로 처리
    const get = async (c, id) => { try { const d = await F.getDoc(ref(c, id)); return d.exists() ? row(d) : null; } catch (e) { if (denied(e)) return null; console.error(e); throw new Error(FAIL); } };
    const rows = async q => (await guard(F.getDocs(q))).docs.map(row);
    const NOADMIN = '관리자 권한이 필요합니다. 다시 로그인해 주세요.';
    const save = async (c, { id, created_at, ...data }) => {
      const r = ref(c, id), b = F.writeBatch(db);
      if (id) b.update(r, data); else b.set(r, { ...data, created_at: F.serverTimestamp() });
      await guard(b.commit(), NOADMIN); return r.id;
    };
    const erase = (c, id) => { const b = F.writeBatch(db); b.delete(ref(c, id)); return guard(b.commit(), NOADMIN); };

    let adminCache = null; // 화면마다 한 번만 확인
    const isAdmin = async () => {
      await auth.authStateReady();
      const u = auth.currentUser;
      if (!u || u.isAnonymous) return false;
      if (!adminCache || adminCache.uid !== u.uid) adminCache = { uid: u.uid, ok: !!(await get('admins', u.uid)) };
      return adminCache.ok;
    };

    /* 후기 비밀번호: 원문은 보내지 않는다. 비밀번호로 만든 증명값을 보안 규칙이 저장된 해시와 비교한다. */
    const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
    const enc = s => new TextEncoder().encode(s);
    const proofOf = async (id, pw) => {
      const k = await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc('ksgi-jeju:' + id), iterations: 100000 }, k, 256));
    };
    const visitor = async () => { await auth.authStateReady(); return (auth.currentUser || (await guard(F.signInAnonymously(auth))).user).uid; };
    const unlock = async (id, pw) => {
      const r = ref('review_unlocks', id + '_' + await visitor());
      await guard(F.setDoc(r, { proof: await proofOf(id, pw) }), MSG_PW);
      return r;
    };
    const fields = r => ({ event_id: r.event_id || null, title: r.title, nickname: r.nickname, body: r.body, video_url: r.video_url || '' });

    const isBlob = r => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(r);
    const dropFiles = async refs => {
      const urls = refs.filter(isBlob);
      if (!urls.length) return;
      try {
        const res = await fetch('/api/media', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await auth.currentUser.getIdToken() }, body: JSON.stringify({ urls }) });
        if (!res.ok) console.warn('파일 정리 실패', res.status);
      } catch (e) { console.warn('파일 정리 실패', e); }
    };

    const events = {
      async list() {
        const c = F.collection(db, 'events');
        const r = await rows(await isAdmin() ? F.query(c) : F.query(c, F.where('published', '==', true)));
        return r.sort((a, b) => b.start_date.localeCompare(a.start_date));
      },
      get: id => get('events', id),
      async save(ev, old) {
        const id = await save('events', ev), keep = mediaRefs(ev);
        await dropFiles(mediaRefs(old).filter(r => !keep.includes(r)));
        return id;
      },
      async remove(ev) { await erase('events', ev.id); await dropFiles(mediaRefs(ev)); }
    };
    const faqs = {
      list: async () => (await rows(F.query(F.collection(db, 'faqs')))).sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)),
      get: id => get('faqs', id), save: f => save('faqs', f), remove: id => erase('faqs', id)
    };
    return {
      demo: false, isAdmin, events, faqs,
      async login(email, password) {
        try { await F.signInWithEmailAndPassword(auth, email, password); }
        catch (e) { throw new Error(e.code === 'auth/too-many-requests' ? '로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.' : e.code === 'auth/network-request-failed' ? FAIL : '이메일 또는 비밀번호를 확인해 주세요.'); }
        if (!(await isAdmin())) { await F.signOut(auth); throw new Error('관리자로 등록되지 않은 계정입니다.'); }
      },
      logout: () => F.signOut(auth),
      async importBasics() {
        if (!(await events.list()).length) await events.save(basicEvent());
        if (!(await faqs.list()).length) for (const f of basicFaqs()) await faqs.save(f);
      },
      reviews: {
        async list({ page = 1, size = 10, q = '', eventId } = {}) {
          const c = F.collection(db, 'reviews'), latest = F.orderBy('created_at', 'desc'), cut = r => r.slice((page - 1) * size, page * size);
          if (eventId) { const r = (await rows(F.query(c, F.where('event_id', '==', eventId)))).sort((a, b) => b.created_at.localeCompare(a.created_at)); return { rows: cut(r), total: r.length }; }
          if (q) { const r = (await rows(F.query(c, latest, F.limit(500)))).filter(x => x.title.toLowerCase().includes(q.toLowerCase())); return { rows: cut(r), total: r.length }; } // 최근 500건에서 검색
          const [r, n] = await Promise.all([rows(F.query(c, latest, F.limit(page * size))), guard(F.getCount(F.query(c)))]);
          return { rows: cut(r), total: n.data().count };
        },
        get: id => get('reviews', id),
        async create(r) {
          const uid = await visitor(), d = ref('reviews'), b = F.writeBatch(db);
          const hash = hex(await crypto.subtle.digest('SHA-256', enc(await proofOf(d.id, r.password))));
          b.set(d, { ...fields(r), created_at: F.serverTimestamp() });
          b.set(ref('review_secrets', d.id), { hash });
          b.set(ref('throttle', uid), { at: F.serverTimestamp() });
          await guard(b.commit(), '방금 글을 등록하셨습니다. 30초 뒤에 다시 시도해 주세요.');
          return d.id;
        },
        async update(id, r) {
          const u = await unlock(id, r.password), b = F.writeBatch(db);
          b.update(ref('reviews', id), fields(r)); b.delete(u);
          await guard(b.commit());
        },
        async remove(id, pw) {
          const u = await unlock(id, pw), b = F.writeBatch(db);
          b.delete(ref('reviews', id)); b.delete(ref('review_secrets', id)); b.delete(u);
          await guard(b.commit());
        },
        async adminRemove(id) {
          const b = F.writeBatch(db);
          b.delete(ref('reviews', id)); b.delete(ref('review_secrets', id));
          await guard(b.commit(), NOADMIN);
        }
      },
      async upload(file) {
        const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
        try {
          const r = await F.upload('media/' + today().slice(0, 7) + '/' + crypto.randomUUID() + '.' + ext, file, { access: 'public', contentType: file.type, handleUploadUrl: '/api/upload', clientPayload: await auth.currentUser.getIdToken() });
          return r.url;
        } catch (e) { console.error(e); throw new Error('파일을 올리지 못했습니다. 파일 크기와 형식을 확인하고, 계속되면 유튜브 주소를 이용해 주세요.'); }
      },
      discard: dropFiles,
      mediaUrl: async r => r
    };
  }

  /* ───────── 체험 모드: localStorage + IndexedDB ───────── */
  function local() {
    const KEY = 'ksgi-jeju-demo-v1';
    let mem;
    const load = () => {
      if (mem) return mem;
      try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* 저장소 사용 불가 */ }
      return mem || (mem = seed());
    };
    const commit = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { throw new Error('브라우저 저장 공간을 사용할 수 없습니다.'); } };
    const nextId = t => 1 + Math.max(0, ...load()[t].map(r => r.id));
    const find = (t, id) => load()[t].find(r => r.id === Number(id)) || null;
    const put = (t, row) => {
      const cur = row.id && find(t, row.id);
      if (cur) Object.assign(cur, row, { id: cur.id });
      else { row = { ...row, id: nextId(t), created_at: new Date().toISOString() }; load()[t].push(row); }
      commit(); return cur ? cur.id : row.id;
    };
    const drop = (t, id) => { load()[t] = load()[t].filter(r => r.id !== Number(id)); commit(); };
    const copy = v => JSON.parse(JSON.stringify(v));
    const hash = s => { let h = 5381; for (const c of 'kj' + s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h; }; // 체험용 확인값일 뿐, 보안 기능이 아님
    const strip = ({ pw, ...r }) => copy(r);
    const idb = (mode, fn) => new Promise((res, rej) => {
      const o = indexedDB.open('ksgi-jeju-media', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('files');
      o.onerror = () => rej(new Error('브라우저 저장 공간을 사용할 수 없습니다.'));
      o.onsuccess = () => {
        const tx = o.result.transaction('files', mode), rq = fn(tx.objectStore('files'));
        tx.oncomplete = () => { res(rq.result); o.result.close(); };
        tx.onabort = tx.onerror = () => { rej(new Error('파일을 저장하지 못했습니다. 저장 공간을 확인해 주세요.')); o.result.close(); };
      };
    });
    const dropFiles = refs => Promise.all(refs.filter(r => r.startsWith('idb:')).map(r => idb('readwrite', s => s.delete(r.slice(4)))));
    return {
      demo: true,
      async isAdmin() { try { return sessionStorage.getItem('kj-admin') === '1'; } catch (e) { return false; } },
      async login() { sessionStorage.setItem('kj-admin', '1'); },
      async logout() { sessionStorage.removeItem('kj-admin'); },
      events: {
        async list() { const a = await this._admin(); return copy(load().events.filter(e => e.published || a)).sort((x, y) => y.start_date.localeCompare(x.start_date)); },
        _admin: async () => sessionStorage.getItem('kj-admin') === '1',
        async get(id) { const e = find('events', id); return e && (e.published || await this._admin()) ? copy(e) : null; },
        async save(ev, old) {
          const id = put('events', copy(ev)), keep = mediaRefs(ev);
          await dropFiles(mediaRefs(old).filter(r => !keep.includes(r)));
          return id;
        },
        async remove(ev) { load().reviews.forEach(r => { if (String(r.event_id) === String(ev.id)) r.event_id = null; }); drop('events', ev.id); await dropFiles(mediaRefs(ev)); }
      },
      faqs: {
        list: async () => copy(load().faqs).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
        get: async id => copy(find('faqs', id)),
        save: async f => put('faqs', f),
        remove: async id => drop('faqs', id)
      },
      reviews: {
        async list({ page = 1, size = 10, q = '', eventId } = {}) {
          const rows = load().reviews.filter(r => (!eventId || String(r.event_id) === String(eventId)) && r.title.toLowerCase().includes(q.toLowerCase()))
            .sort((a, b) => b.created_at.localeCompare(a.created_at));
          return { rows: rows.slice((page - 1) * size, page * size).map(strip), total: rows.length };
        },
        async get(id) { const r = find('reviews', id); return r && strip(r); },
        async create({ password, ...r }) { return put('reviews', { ...r, pw: hash(password) }); },
        async update(id, { password, ...r }) { if (find('reviews', id)?.pw !== hash(password)) throw new Error(MSG_PW); put('reviews', { ...r, id }); },
        async remove(id, pw) { if (find('reviews', id)?.pw !== hash(pw)) throw new Error(MSG_PW); drop('reviews', id); },
        adminRemove: async id => drop('reviews', id)
      },
      async upload(file) { const k = Date.now() + '-' + Math.random().toString(36).slice(2); await idb('readwrite', s => s.put(file, k)); return 'idb:' + k; },
      discard: dropFiles,
      async mediaUrl(ref) {
        if (!ref.startsWith('idb:')) return ref;
        const f = await idb('readonly', s => s.get(ref.slice(4)));
        return f ? URL.createObjectURL(f) : '';
      }
    };

    function seed() {
      const t = today(), at = n => addDays(t, n);
      const ex = (id, title, keywords, s, e, time_text, summary, body, videos = []) => ({
        id, title: '[예시] ' + title, keywords, start_date: at(s), end_date: at(e), time_text, place: '한국SGI 제주', address: '제주시 임항로 258',
        target: '누구나', fee: '무료', contact: C.phone, summary, body: body + '\n\n화면 구성을 보여드리기 위한 예시이며, 실제로 열리는 행사가 아닙니다.', poster: '', videos, published: true, created_at: at(-1) + 'T00:00:00Z' });
      return {
        events: [
          ex(1, '시민과 함께하는 희망음악회', ['문화'], 13, 13, '오후 3시 ~ 4시 30분', '온 가족이 함께 즐기는 합창과 관악 연주회', '합창과 관악 연주로 새해의 희망을 나누는 음악회입니다. 공연 시작 30분 전부터 입장할 수 있습니다.', [{ type: 'file', ref: 'assets/media/sample.mp4', title: '예시 영상 (직접 올린 파일)' }]),
          ex(2, '바다를 지키는 해안 정화 활동', ['나눔', '평화'], 27, 27, '오전 10시 ~ 12시', '제주 바닷가를 함께 걸으며 쓰레기를 줍는 봉사 활동', '장갑과 봉투는 현장에서 나누어 드립니다. 편한 신발과 물병을 준비해 주세요.'),
          ex(3, '어린이 그림·글짓기 교실', ['교육', '문화'], 41, 42, '오후 1시 ~ 4시', '제주의 자연을 주제로 그리고 쓰는 이틀 과정', '첫째 날에는 그림을, 둘째 날에는 짧은 글을 완성합니다. 필기구와 색연필을 준비해 주세요.'),
          ex(4, '핵무기 없는 세계 평화 전시', ['평화'], 55, 69, '오전 11시 ~ 오후 5시', '사진과 패널로 만나는 평화 이야기', '관람 순서에 따라 전시 해설을 들을 수 있습니다.'),
          { ...basicEvent(), id: 5, created_at: '2026-11-20T00:00:00Z' }
        ],
        reviews: [
          { id: 1, event_id: null, title: '행사후기 게시판 이용 방법', nickname: '운영자', video_url: '', pw: 0, created_at: at(-1) + 'T01:00:00Z', body: '행사에 다녀오신 뒤 느낀 점을 자유롭게 남겨 주세요.\n\n참여한 행사를 선택하면 해당 행사 안내 화면에도 후기가 함께 표시됩니다. 유튜브나 비메오 영상 주소를 넣으면 글 안에서 바로 재생됩니다.\n\n다른 분의 얼굴이나 이름, 연락처가 드러나는 내용은 본인의 동의를 받은 뒤 올려 주세요.' }
        ],
        faqs: basicFaqs().map((f, i) => ({ ...f, id: i + 1, created_at: at(-1) + 'T00:00:00Z' }))
      };
    }
  }

  window.KJ = { store: C.firebase.apiKey && C.firebase.projectId ? remote() : local(), KEYWORDS, today, addDays };
})();
