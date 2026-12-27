(async () => {
  const { $, esc, store } = KJ, form = $('#form'), id = KJ.idParam();
  if (!(await KJ.requireAdmin())) return;
  const FIELDS = ['title', 'start_date', 'end_date', 'time_text', 'place', 'address', 'target', 'fee', 'contact', 'summary', 'body'];
  let old = null, posterRef = '', videos = [], keywords = [];
  if (id) {
    old = await store.events.get(id).catch(() => null);
    if (!old) return KJ.notFound($('#main'), 'event_list.html');
    $('h1').textContent = '행사 수정'; document.title = '행사 수정 | ' + KJ.C.siteName;
    FIELDS.forEach(k => $('#' + k).value = old[k]);
    if (old.end_date === old.start_date) $('#end_date').value = '';
    $('#published').checked = old.published; posterRef = old.poster; videos = old.videos.map(v => ({ ...v })); keywords = [...old.keywords];
    $('#cancel').href = 'event_detail.html?id=' + id;
  } else { $('#place').value = KJ.C.siteName; $('#address').value = KJ.C.mapQuery; $('#contact').value = KJ.C.phone; }
  form.hidden = false;

  $('#kws').innerHTML = KJ.KEYWORDS.map(k => `<label><input type="checkbox" value="${k}"${keywords.includes(k) ? ' checked' : ''}> ${k} 행사</label>`).join('');
  $('#kws').onchange = e => { keywords = keywords.filter(k => k !== e.target.value); if (e.target.checked) keywords.push(e.target.value); };

  const drawPoster = () => {
    $('#posterNow').innerHTML = posterRef ? `<p class="poster-now"><img alt="현재 포스터" data-media="${esc(posterRef)}"><button type="button" class="btn small line">포스터 빼기</button></p>` : '';
    const b = $('#posterNow button'); if (b) b.onclick = () => { posterRef = ''; drawPoster(); };
    KJ.hydrate($('#posterNow'));
  };
  $('#poster').onchange = e => { const f = e.target.files[0]; if (f && (!/^image\/(jpeg|png|webp|gif)$/.test(f.type) || f.size > 10 * 1048576)) { alert('JPG, PNG, WebP, GIF 형식의 10MB 이하 이미지만 올릴 수 있습니다.'); e.target.value = ''; } };
  drawPoster();

  /* 동영상: 새 파일은 저장 버튼을 누를 때 업로드 */
  const NAME = { youtube: '유튜브', vimeo: '비메오', file: '파일' }, verr = m => $('#verr').textContent = m || '';
  $('#vhelp').textContent = `MP4, WebM, MOV. ${KJ.C.maxVideoMB}MB 이하. 더 긴 영상은 유튜브에 올린 뒤 주소를 넣어 주세요.`;
  const drawVideos = () => {
    $('#videos').innerHTML = videos.map((v, i) => `<li><span>${NAME[v.type]}</span><input aria-label="${i + 1}번 동영상 제목" placeholder="동영상 제목" maxlength="80" value="${esc(v.title || '')}"><small>${esc(v.file ? v.file.name : v.type === 'file' ? '올린 파일' : v.ref)}</small><button type="button" class="btn small line" aria-label="${i + 1}번 동영상 빼기">빼기</button></li>`).join('');
    [...$('#videos').children].forEach((li, i) => { $('input', li).oninput = e => videos[i].title = e.target.value; $('button', li).onclick = () => { videos.splice(i, 1); drawVideos(); }; });
  };
  const addUrl = () => {
    const raw = $('#vurl').value.trim(); if (!raw) return true;
    const v = KJ.parseVideo(raw);
    if (!v) { verr('유튜브 또는 비메오의 동영상 주소를 확인해 주세요.'); return false; }
    verr(); videos.push({ type: v.type, ref: v.ref, title: '' }); $('#vurl').value = ''; drawVideos(); return true;
  };
  $('#addUrl').onclick = addUrl;
  $('#vurl').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } };
  $('#vfile').onchange = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (!/^video\/(mp4|webm|quicktime)$/.test(f.type)) return verr('MP4, WebM, MOV 형식만 올릴 수 있습니다.');
    if (f.size > KJ.C.maxVideoMB * 1048576) return verr(`파일이 ${Math.ceil(f.size / 1048576)}MB입니다. ${KJ.C.maxVideoMB}MB 이하로 줄이거나 유튜브 주소를 이용해 주세요.`);
    verr(); videos.push({ type: 'file', file: f, title: '' }); drawVideos();
  };
  drawVideos();

  KJ.onSubmit(form, async () => {
    if (!addUrl()) throw new Error('동영상 주소를 확인해 주세요.');
    if (!keywords.length) throw new Error('키워드를 1개 이상 골라 주세요.');
    const ev = {}; FIELDS.forEach(k => ev[k] = $('#' + k).value.trim());
    ev.end_date = ev.end_date || ev.start_date;
    if (ev.end_date < ev.start_date) throw new Error('종료일이 시작일보다 빠릅니다.');
    const btn = $('[type=submit]', form), uploaded = [];
    const send = async f => { btn.textContent = '파일 올리는 중'; const r = await store.upload(f); uploaded.push(r); return r; };
    let saved;
    try {
      const f = $('#poster').files[0];
      ev.poster = f ? await send(f) : posterRef;
      ev.videos = [];
      for (const v of videos) ev.videos.push({ type: v.type, ref: v.file ? await send(v.file) : v.ref, title: (v.title || '').trim() });
      ev.keywords = keywords; ev.published = $('#published').checked;
      if (id) ev.id = id;
      saved = await store.events.save(ev, old);
    } catch (e) { await store.discard(uploaded).catch(() => {}); throw e; }
    finally { btn.textContent = '저장'; }
    KJ.flash('행사를 저장했습니다.'); location.href = 'event_detail.html?id=' + saved;
  });
})();
