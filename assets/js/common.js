/* 모든 페이지가 함께 쓰는 머리말·꼬리말과 도우미 */
(function () {
  const C = window.KJ_CONFIG, S = KJ.store;
  const ROOT = new URL('../../', document.currentScript.src).href;
  const url = p => ROOT + p;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);
  const idParam = () => /^[\w-]{1,40}$/.test(params.get('id') || '') ? params.get('id') : null;
  const ART = { 평화: 'peace', 문화: 'culture', 교육: 'education', 나눔: 'sharing' };

  /* 날짜 */
  const WD = '일월화수목금토';
  const parts = iso => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d, w: WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] }; };
  const fmt = iso => { const p = parts(iso); return `${p.y}년 ${p.m}월 ${p.d}일(${p.w})`; };
  const fmtRange = e => {
    if (e.start_date === e.end_date) return fmt(e.start_date);
    const a = parts(e.start_date), b = parts(e.end_date);
    return `${fmt(e.start_date)} ~ ${a.y !== b.y ? b.y + '년 ' : ''}${b.m}월 ${b.d}일(${b.w})`;
  };
  const stamp = ts => new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replaceAll('-', '.');
  const status = e => {
    const t = KJ.today();
    if (e.end_date < t) return { key: 'past', label: '종료' };
    if (e.start_date <= t) return { key: 'now', label: '진행 중' };
    return { key: 'soon', label: 'D-' + Math.round((Date.parse(e.start_date) - Date.parse(t)) / 864e5) };
  };

  /* 동영상 주소 해석: 유튜브·비메오만 허용 */
  function parseVideo(raw) {
    let u; try { u = new URL(raw.trim()); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.replace(/^(www|m|music)\./, ''), seg = u.pathname.split('/').filter(Boolean);
    let id;
    if (h === 'youtu.be') id = seg[0];
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') id = seg[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(seg[0]) ? seg[1] : null;
    if (id && /^[\w-]{11}$/.test(id)) return { type: 'youtube', ref: id, url: 'https://www.youtube.com/watch?v=' + id };
    if (h === 'vimeo.com' || h === 'player.vimeo.com') {
      const i = seg.findIndex(s => /^\d+$/.test(s));
      if (i >= 0) {
        const hash = /^[\da-f]{6,}$/i.test(seg[i + 1] || '') ? seg[i + 1] : u.searchParams.get('h');
        const ref = seg[i] + (hash && /^[\da-f]+$/i.test(hash) ? '/' + hash : '');
        return { type: 'vimeo', ref, url: 'https://vimeo.com/' + ref };
      }
    }
    return null;
  }
  function videoHTML(v) {
    const title = esc(v.title || '행사 영상');
    if (v.type === 'file') return `<figure class="video"><video controls playsinline preload="metadata" data-media="${esc(v.ref)}" aria-label="${title}"></video>${v.title ? `<figcaption>${title}</figcaption>` : ''}</figure>`;
    const [id, hash] = String(v.ref).split('/');
    const yt = v.type === 'youtube';
    const src = yt ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0` : `https://player.vimeo.com/video/${encodeURIComponent(id)}${hash ? '?h=' + encodeURIComponent(hash) : ''}`;
    const link = yt ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(id) : 'https://vimeo.com/' + encodeURIComponent(id) + (hash ? '/' + encodeURIComponent(hash) : '');
    return `<figure class="video"><iframe src="${src}" title="${title}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>
      <figcaption>${v.title ? title + ' · ' : ''}<a href="${link}" target="_blank" rel="noopener">${yt ? '유튜브' : '비메오'}에서 보기</a></figcaption></figure>`;
  }
  /* data-media 속성을 실제 주소로 연결 */
  const hydrate = el => Promise.all([...el.querySelectorAll('[data-media]')].map(async n => {
    try {
      const s = await S.mediaUrl(n.dataset.media);
      if (s) n.src = /^(https?:|blob:)/.test(s) ? s : url(s);
      if (n.tagName === 'IMG') n.onerror = () => { n.onerror = null; n.src = url('assets/img/peace.svg'); };
    } catch (e) { console.warn(e); }
  }));

  const poster = e => `<img alt="" loading="lazy" data-media="${esc(e.poster || `assets/img/${ART[e.keywords[0]] || 'peace'}.svg`)}">`;
  const tags = e => `<span class="tags">${e.keywords.map(k => `<span class="tag ${ART[k] || ''}">${esc(k)} 행사</span>`).join('')}</span>`;
  const badge = e => { const s = status(e); return `<span class="badge ${s.key}">${s.label}</span>`; };
  const eventCard = e => `<li class="card"><a href="${url('event/event_detail.html?id=' + esc(e.id))}">
    <span class="thumb">${poster(e)}${badge(e)}${(e.videos || []).length ? '<span class="has-video">영상</span>' : ''}</span>
    ${tags(e)}<strong>${esc(e.title)}${e.published ? '' : ' (비공개)'}</strong>
    <span class="meta">${fmtRange(e)}</span><span class="meta">${esc(e.place)}</span></a></li>`;
  const text = s => esc(s).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

  /* ───────── 내용 세트(이미지+글) ─────────
     글의 sets에 [{ image, text }]로 저장하고, body에는 글만 이어 붙여 함께 둔다. 세트가 없던 예전 글은 body를 그대로 보여준다. */
  const MAX_SETS = 20, PHOTO_ONLY = '(사진)';
  const hasSets = r => Array.isArray(r.sets) && r.sets.length > 0;
  const hasBody = r => hasSets(r) || !!r.body;
  const bodyHTML = r => hasSets(r)
    ? `<div class="sets">${r.sets.map((s, i) => `<div class="set">${s.image ? `<img alt="${esc(r.title)} 사진 ${i + 1}" loading="lazy" data-media="${esc(s.image)}">` : ''}${s.text ? `<div>${text(s.text)}</div>` : ''}</div>`).join('')}</div>`
    : text(r.body);
  const imageOk = f => /^image\/(jpeg|png|webp|gif)$/.test(f.type) && f.size <= 10 * 1048576;
  const IMAGE_RULE = 'JPG, PNG, WebP, GIF 형식의 10MB 이하 이미지만 올릴 수 있습니다.';

  /* 세트 편집기. 새 이미지는 저장 버튼을 누를 때 업로드한다. */
  function setEditor(el, r, max) {
    el.innerHTML = '<div class="set-list"></div><button class="btn line" type="button">+ 세트 추가</button><small>세트마다 이미지와 글을 함께 넣거나 하나만 넣을 수 있습니다. 위에서부터 차례로 보입니다.</small>';
    const list = el.firstElementChild, addBtn = el.children[1], data = new Map();
    const items = () => [...list.children].map(n => data.get(n));
    const renumber = () => {
      const a = [...list.children];
      a.forEach((n, i) => {
        n.setAttribute('aria-label', `세트 ${i + 1}`); $('.set-no', n).textContent = `세트 ${i + 1}`;
        $('.up', n).disabled = i === 0; $('.down', n).disabled = i === a.length - 1;
      });
      addBtn.disabled = a.length >= MAX_SETS;
    };
    const add = ({ image = '', text: t = '' } = {}) => {
      const s = { image, file: null, text: t }, n = document.createElement('div');
      let blob = '';
      n.className = 'set-edit'; n.setAttribute('role', 'group'); data.set(n, s);
      n.innerHTML = `<div class="set-head"><b class="set-no"></b><button type="button" class="btn small line up">위로</button><button type="button" class="btn small line down">아래로</button><button type="button" class="btn small line del">세트 삭제</button></div>
        <div class="set-cols"><div><div class="set-img"></div><label class="btn small line pick"><span></span><input class="sr" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label><button type="button" class="btn small line noimg">이미지 빼기</button></div>
        <label><span class="lb">글</span><textarea rows="7" maxlength="${max}"></textarea></label></div>`;
      const draw = () => {
        if (blob) { URL.revokeObjectURL(blob); blob = ''; }
        const has = s.file || s.image, box = $('.set-img', n);
        box.innerHTML = has ? `<img alt="고른 이미지"${s.file ? '' : ` data-media="${esc(s.image)}"`}>` : '<span>이미지 없음</span>';
        if (s.file) box.firstChild.src = blob = URL.createObjectURL(s.file); else hydrate(box);
        $('.pick span', n).textContent = has ? '이미지 바꾸기' : '이미지 고르기'; $('.noimg', n).hidden = !has;
      };
      $('textarea', n).value = t;
      $('textarea', n).oninput = e => s.text = e.target.value;
      $('input', n).onchange = e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        if (!imageOk(f)) return alert(IMAGE_RULE);
        s.file = f; draw();
      };
      $('.noimg', n).onclick = () => { s.file = null; s.image = ''; draw(); $('.pick input', n).focus(); };
      $('.up', n).onclick = () => { n.previousElementSibling.before(n); renumber(); n.scrollIntoView({ block: 'nearest' }); };
      $('.down', n).onclick = () => { n.nextElementSibling.after(n); renumber(); n.scrollIntoView({ block: 'nearest' }); };
      $('.del', n).onclick = () => {
        if ((s.file || s.image || s.text.trim()) && !confirm('이 세트를 삭제할까요?')) return;
        if (blob) URL.revokeObjectURL(blob);
        data.delete(n); n.remove(); if (!list.children.length) add(); renumber(); addBtn.focus();
      };
      list.append(n); draw(); renumber(); return n;
    };
    addBtn.onclick = () => { const n = add(); n.scrollIntoView({ block: 'center' }); $('.pick input', n).focus({ preventScroll: true }); };
    if (r && hasSets(r)) r.sets.forEach(add); else add({ text: r ? r.body : '' });
    return {
      /* 업로드 전에 부르는 확인. 내용이 하나라도 있으면 true */
      check() {
        const n = items().map(s => s.text.trim()).filter(Boolean).join('\n\n').length;
        if (n > max) throw new Error(`글이 모두 합쳐 ${n.toLocaleString()}자입니다. ${max.toLocaleString()}자 이하로 줄여 주세요.`);
        return items().some(s => s.file || s.image || s.text.trim());
      },
      async collect(send) {
        const sets = [];
        for (const s of items()) {
          const t = s.text.trim(); if (!s.file && !s.image && !t) continue;
          sets.push({ image: s.file ? await send(s.file) : s.image, text: t });
        }
        return { sets, body: sets.map(s => s.text).filter(Boolean).join('\n\n') || (sets.length ? PHOTO_ONLY : '') };
      }
    };
  }
  /* 파일을 올리며 저장. 실패하면 이번에 올린 파일을 지운다. */
  async function withUploads(btn, fn) {
    const label = btn.textContent, uploaded = [];
    try { return await fn(async f => { btn.textContent = '파일 올리는 중'; const r = await S.upload(f); uploaded.push(r); return r; }); }
    catch (e) { await S.discard(uploaded).catch(() => {}); throw e; }
    finally { btn.textContent = label; }
  }

  /* 페이지 번호 */
  const pager = (page, pages, href) => {
    if (pages < 2) return '';
    const a = Math.max(1, Math.min(page - 2, pages - 4)), out = [];
    if (page > 1) out.push(`<a href="${esc(href(page - 1))}">이전</a>`);
    for (let i = a; i <= Math.min(pages, a + 4); i++) out.push(`<a href="${esc(href(i))}"${i === page ? ' aria-current="page"' : ''}>${i}</a>`);
    if (page < pages) out.push(`<a href="${esc(href(page + 1))}">다음</a>`);
    return `<nav class="pager" aria-label="페이지">${out.join('')}</nav>`;
  };

  let toastTimer;
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = '', 3200);
  }
  const flash = m => { try { sessionStorage.setItem('kj-flash', m); } catch (e) { /* 무시 */ } };
  const empty = (title, body = '', link = '') => `<div class="empty"><strong>${title}</strong>${body ? `<p>${body}</p>` : ''}${link}</div>`;
  const notFound = (el, list) => { el.innerHTML = empty('찾으시는 글이 없습니다.', '삭제되었거나 주소가 잘못되었을 수 있습니다.', `<a class="btn" href="${list}">목록으로</a>`); };

  /* 저장 버튼: 중복 클릭 방지 + 오류 표시 */
  function onSubmit(form, fn) {
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const b = form.querySelector('[type=submit]'), err = form.querySelector(':scope > .error');
      err.textContent = ''; b.disabled = true;
      try { await fn(); } catch (e) { err.textContent = e.message || '저장하지 못했습니다.'; err.scrollIntoView({ block: 'center' }); }
      b.disabled = false;
    });
  }
  /* 관리자 전용 화면 */
  async function requireAdmin() {
    if (await S.isAdmin()) return true;
    location.replace(url('admin/login.html?next=' + encodeURIComponent(location.href.slice(ROOT.length))));
    return false;
  }

  /* ───────── 머리말·꼬리말 ───────── */
  const here = document.body.dataset.section || '';
  const MENU = [
    ['SGI', 'sgi', 'sgi/about.html', [['SGI 소개', 'sgi/about.html'], ['오시는길', 'sgi/contact_us.html']]],
    ['행사안내', 'event', 'event/event_list.html', [['예정·진행 행사', 'event/event_list.html'], ['지난 행사', 'event/event_list.html?when=past']]],
    ['커뮤니티', 'board', 'board/free/list.html', [['행사후기', 'board/free/list.html'], ['이용안내', 'board/faq/list.html']]]
  ];
  const path = location.href.slice(ROOT.length).split('#')[0];
  const cur = p => (path === p || (path.startsWith(p + '?') && !path.includes('when=past'))) ? ' aria-current="page"' : '';
  if (S.demo) document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex">'); // 예시 내용이 검색되지 않도록
  const LOGO = `<a class="logo" href="${url('index.html')}"><img src="${url('assets/img/logo.svg')}" width="163" height="46" alt="한국SGI"><span>제주</span></a>`;
  const header = document.createElement('header');
  header.className = 'top';
  header.innerHTML = `<a class="skip" href="#main">본문 바로가기</a>
    ${S.demo ? `<p class="demo">체험 모드입니다. [예시] 행사는 실제 행사가 아니며, 등록한 내용은 지금 이 브라우저에만 저장됩니다.</p>` : ''}
    <div class="bar">${LOGO}
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="gnb">메뉴</button>
    <nav id="gnb" aria-label="주 메뉴"><ul>${MENU.map(([n, k, h, sub]) => `<li class="${here === k ? 'on' : ''}"><a href="${url(h)}">${n}</a><ul>${sub.map(([t, p]) => `<li><a href="${url(p)}"${cur(p)}>${t}</a></li>`).join('')}</ul></li>`).join('')}</ul></nav></div>`;
  document.body.prepend(header);
  const mb = $('.menu-btn', header);
  const setMenu = on => { mb.setAttribute('aria-expanded', on); header.classList.toggle('open', on); };
  mb.onclick = () => setMenu(mb.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); mb.focus(); } });

  /* ───────── 스크롤하면 모듈이 차례로 떠오름 ─────────
     나중에 불러온 목록도 잡히도록 본문 변화를 지켜본다. 입력 화면과 '동작 줄이기' 설정에서는 쓰지 않는다. */
  const MODULES = '.block-head,.kinds h2,.kinds li,.cards>li,.lines>li,.feature-video>*,.prose-2>h2,.prose-2>div,.values>li,.block>h2,.acts>article,.history>li,.contact>*,.filters,.count-row,.faq>details,.ask,.detail-top>*,.body>h2,.body>p,.set,#detail .video,.post>h1,.post>.by,.post>.linked,.post>.video,.empty';
  const main = $('#main');
  KJ.reveal = () => {};
  if (main && window.IntersectionObserver && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seen = new WeakSet();
    const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
      const n = e.target; io.unobserve(n);
      n.style.setProperty('--rv', Math.min(i, 5) * .09 + 's');
      n.classList.replace('rv', 'rv-on');
      n.addEventListener('animationend', function done(x) { if (x.target === n) { n.classList.remove('rv-on'); n.style.removeProperty('--rv'); n.removeEventListener('animationend', done); } });
    }), { rootMargin: '0px 0px -7% 0px' });
    const scan = root => [...(root.matches(MODULES) ? [root] : []), ...root.querySelectorAll(MODULES)].forEach(n => {
      if (seen.has(n) || n.closest('form.form,.wait') || n.parentElement.closest('.rv,.rv-on')) return;
      seen.add(n); n.classList.add('rv'); io.observe(n);
    });
    KJ.reveal = scan; // 불러오는 동안 숨겨 둔(.wait) 모듈을 나중에 등록할 때 사용
    scan(main);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.isConnected) scan(n); }))).observe(main, { childList: true, subtree: true });
  }

  const footer = document.createElement('footer');
  footer.innerHTML = `<div class="wrap"><div>${LOGO}<p>${esc(C.address)}<br>전화 <a href="tel:${esc(C.phone)}">${esc(C.phone)}</a></p></div>
    <nav aria-label="바로가기"><a href="${url('sgi/contact_us.html')}">오시는길</a><a href="${url('board/faq/list.html')}">이용안내</a><a href="${esc(C.officialSite)}" target="_blank" rel="noopener">한국SGI 공식 홈페이지</a><span id="adminLink"></span></nav></div>`;
  document.body.append(footer);
  const admin = S.isAdmin().catch(() => false);
  admin.then(a => {
    document.documentElement.classList.toggle('is-admin', a);
    const el = $('#adminLink');
    if (!a) { el.innerHTML = `<a href="${url('admin/login.html')}">관리자</a>`; return; }
    el.innerHTML = `<a href="${url('event/event_write.html')}">행사 등록</a><button type="button">관리자 로그아웃</button>`;
    $('button', el).onclick = async () => { await S.logout(); location.href = url('index.html'); };
  });
  try { const m = sessionStorage.getItem('kj-flash'); if (m) { sessionStorage.removeItem('kj-flash'); toast(m); } } catch (e) { /* 무시 */ }

  Object.assign(KJ, { C, url, $, esc, params, idParam, parts, fmt, fmtRange, stamp, status, parseVideo, videoHTML, hydrate, poster, tags, badge, eventCard, text, hasBody, bodyHTML, imageOk, IMAGE_RULE, setEditor, withUploads, pager, toast, flash, empty, notFound, onSubmit, requireAdmin, admin,
    /* 데이터를 못 불러왔을 때 빈 화면 대신 안내 */
    run: (el, fn) => fn().catch(e => { console.error(e); el.innerHTML = empty('내용을 불러오지 못했습니다.', '인터넷 연결을 확인하고 새로고침해 주세요.'); }) });
})();
