/* 데이터 저장소. Supabase가 설정되면 DB를, 아니면 이 브라우저(체험 모드)를 사용합니다. */
(function () {
  const C = window.KJ_CONFIG;
  const KEYWORDS = ['평화', '문화', '교육', '나눔'];
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const mediaRefs = ev => ev ? [ev.poster, ...(ev.videos || []).filter(v => v.type === 'file').map(v => v.ref)].filter(Boolean) : [];
  const MSG_PW = '비밀번호가 맞지 않습니다.';

  /* ───────── 실제 운영: Supabase ───────── */
  function remote() {
    const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
    const ok = async q => {
      const { data, error, count } = await q;
      if (error) { console.error(error); throw new Error(/[가-힣]/.test(error.message) ? error.message : '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
      return count == null ? data : { rows: data, total: count };
    };
    const must = rows => { if (!rows || !rows.length) throw new Error('권한이 없거나 이미 삭제된 글입니다.'); return rows[0]; };
    const prefix = C.supabaseUrl.replace(/\/$/, '') + '/storage/v1/object/public/media/';
    const dropFiles = async refs => {
      const paths = refs.filter(r => r.startsWith(prefix)).map(r => decodeURIComponent(r.slice(prefix.length)));
      if (paths.length) { const { error } = await sb.storage.from('media').remove(paths); if (error) console.warn('파일 정리 실패', error); }
    };
    const RC = 'id,event_id,title,nickname,body,video_url,created_at';
    const rArgs = r => ({ p_event_id: r.event_id, p_title: r.title, p_nickname: r.nickname, p_body: r.body, p_video_url: r.video_url, p_password: r.password });
    return {
      demo: false,
      async isAdmin() {
        const { data } = await sb.auth.getSession();
        if (!data.session) return false;
        return !!(await ok(sb.rpc('is_admin')));
      },
      async login(email, password) {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw new Error('이메일 또는 비밀번호를 확인해 주세요.');
        if (!(await this.isAdmin())) { await sb.auth.signOut(); throw new Error('관리자로 등록되지 않은 계정입니다.'); }
      },
      async logout() { await sb.auth.signOut(); },
      events: {
        list: () => ok(sb.from('events').select('*').order('start_date', { ascending: false })),
        get: id => ok(sb.from('events').select('*').eq('id', id).maybeSingle()),
        async save(ev, old) {
          const { id, created_at, ...row } = ev;
          const saved = must(await ok(id ? sb.from('events').update(row).eq('id', id).select() : sb.from('events').insert(row).select()));
          const keep = mediaRefs(saved);
          await dropFiles(mediaRefs(old).filter(r => !keep.includes(r)));
          return saved.id;
        },
        async remove(ev) { must(await ok(sb.from('events').delete().eq('id', ev.id).select('id'))); await dropFiles(mediaRefs(ev)); }
      },
      faqs: {
        list: () => ok(sb.from('faqs').select('*').order('sort_order').order('id')),
        get: id => ok(sb.from('faqs').select('*').eq('id', id).maybeSingle()),
        async save({ id, ...row }) { return must(await ok(id ? sb.from('faqs').update(row).eq('id', id).select('id') : sb.from('faqs').insert(row).select('id'))).id; },
        async remove(id) { must(await ok(sb.from('faqs').delete().eq('id', id).select('id'))); }
      },
      reviews: {
        list({ page = 1, size = 10, q = '', eventId } = {}) {
          let s = sb.from('reviews').select(RC, { count: 'exact' });
          if (eventId) s = s.eq('event_id', eventId);
          if (q) s = s.ilike('title', '%' + q.replace(/[\\%_]/g, '\\$&') + '%');
          return ok(s.order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1));
        },
        get: id => ok(sb.from('reviews').select(RC).eq('id', id).maybeSingle()),
        create: r => ok(sb.rpc('create_review', rArgs(r))),
        async update(id, r) { if (!(await ok(sb.rpc('update_review', { p_id: id, ...rArgs(r) })))) throw new Error(MSG_PW); },
        async remove(id, pw) { if (!(await ok(sb.rpc('delete_review', { p_id: id, p_password: pw })))) throw new Error(MSG_PW); },
        async adminRemove(id) { must(await ok(sb.from('reviews').delete().eq('id', id).select('id'))); }
      },
      async upload(file) {
        const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
        const path = today().slice(0, 7) + '/' + crypto.randomUUID() + '.' + ext;
        const { error } = await sb.storage.from('media').upload(path, file, { cacheControl: '31536000', contentType: file.type });
        if (error) { console.error(error); throw new Error('파일을 올리지 못했습니다. 파일 크기와 형식을 확인해 주세요.'); }
        return prefix + path;
      },
      discard: dropFiles,
      mediaUrl: async ref => ref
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
        async remove(ev) { load().reviews.forEach(r => { if (r.event_id === ev.id) r.event_id = null; }); drop('events', ev.id); await dropFiles(mediaRefs(ev)); }
      },
      faqs: {
        list: async () => copy(load().faqs).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
        get: async id => copy(find('faqs', id)),
        save: async f => put('faqs', f),
        remove: async id => drop('faqs', id)
      },
      reviews: {
        async list({ page = 1, size = 10, q = '', eventId } = {}) {
          const rows = load().reviews.filter(r => (!eventId || r.event_id === Number(eventId)) && r.title.toLowerCase().includes(q.toLowerCase()))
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
          { id: 5, title: '변혁의 첫걸음 - 인권교육의 힘 展', keywords: ['평화', '교육'], start_date: '2026-11-20', end_date: '2026-12-05', time_text: '오전 11시 ~ 오후 5시 (11월 21·24·25·28일, 12월 1일은 오후 9시까지)', place: '서제주희망문화회관 3층 전시실', address: '제주시 월광로 59', target: '', fee: '무료', contact: '', poster: '', videos: [], published: true, created_at: '2026-11-20T00:00:00Z',
            summary: '세계인권선언부터 각국의 인권교육 사례까지 15개 패널로 살펴본 순회 전시입니다.',
            body: '1948년 세계인권선언 채택을 비롯한 인권 보호의 발자취를 돌아보고, 튀르키예·포르투갈·부르키나파소·페루의 인권교육 실천 사례를 15개 패널로 소개했습니다.\n\n정부와 시민사회의 역할을 짚고, 개인이 일상에서 실천할 수 있는 방법도 함께 제안했습니다.\n\n이 전시는 유엔 인권교육훈련선언 채택 5주년을 기념해 제작되어 2017년 스위스 제네바 유엔 유럽본부에서 처음 공개된 순회 전시입니다. 제주4·3의 아픔을 간직한 제주에서 평화와 인권의 가치를 지역사회와 나누고자 마련했습니다.' }
        ],
        reviews: [
          { id: 1, event_id: null, title: '행사후기 게시판 이용 방법', nickname: '운영자', video_url: '', pw: 0, created_at: at(-1) + 'T01:00:00Z', body: '행사에 다녀오신 뒤 느낀 점을 자유롭게 남겨 주세요.\n\n참여한 행사를 선택하면 해당 행사 안내 화면에도 후기가 함께 표시됩니다. 유튜브나 비메오 영상 주소를 넣으면 글 안에서 바로 재생됩니다.\n\n다른 분의 얼굴이나 이름, 연락처가 드러나는 내용은 본인의 동의를 받은 뒤 올려 주세요.' }
        ],
        faqs: [
          ['행사 참여', '행사 일정은 어디에서 확인하나요?', '행사안내 메뉴에서 예정된 행사와 지난 행사를 모두 볼 수 있습니다.\n평화·문화·교육·나눔 키워드를 누르면 원하는 분야만 모아 볼 수 있습니다.'],
          ['행사 참여', '참가 대상과 참가비는 어떻게 되나요?', "행사마다 다릅니다. 행사 상세 화면의 '대상'과 '참가비' 항목을 확인해 주세요.\n표시되지 않은 내용은 064-758-7480으로 문의해 주세요."],
          ['방문·교통', '한국SGI 제주는 어디에 있나요?', '제주특별자치도 제주시 임항로 258 (건입동)입니다.\nSGI > 오시는길 메뉴에서 지도와 길찾기를 이용할 수 있습니다. 행사 장소는 행사마다 다를 수 있으니 상세 화면을 꼭 확인해 주세요.'],
          ['방문·교통', '주차할 수 있나요?', '주차 가능 여부는 행사 장소와 규모에 따라 달라집니다. 방문 전에 064-758-7480으로 확인해 주세요.'],
          ['커뮤니티', '행사후기는 누구나 쓸 수 있나요?', '네. 회원가입 없이 별명과 비밀번호만 입력하면 글을 남길 수 있습니다.\n비밀번호는 글을 고치거나 지울 때 필요하니 꼭 기억해 주세요.'],
          ['커뮤니티', '후기에 동영상을 올릴 수 있나요?', '유튜브나 비메오에 올린 영상의 주소를 글쓰기 화면에 붙여 넣으면 후기에서 바로 재생됩니다.']
        ].map(([category, title, body], i) => ({ id: i + 1, category, title, body, sort_order: (i + 1) * 10, created_at: at(-1) + 'T00:00:00Z' }))
      };
    }
  }

  window.KJ = { store: C.supabaseUrl && C.supabaseKey ? remote() : local(), KEYWORDS, today, addDays };
})();
