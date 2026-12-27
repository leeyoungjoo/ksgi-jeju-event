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

  Object.assign(KJ, { C, url, $, esc, params, idParam, parts, fmt, fmtRange, stamp, status, parseVideo, videoHTML, hydrate, poster, tags, badge, eventCard, text, pager, toast, flash, empty, notFound, onSubmit, requireAdmin, admin,
    /* 데이터를 못 불러왔을 때 빈 화면 대신 안내 */
    run: (el, fn) => fn().catch(e => { console.error(e); el.innerHTML = empty('내용을 불러오지 못했습니다.', '인터넷 연결을 확인하고 새로고침해 주세요.'); }) });
})();
