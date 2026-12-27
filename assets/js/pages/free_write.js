(async () => {
  const { $, esc, store, params } = KJ, form = $('#form'), id = KJ.idParam();
  try {
    const events = (await store.events.list()).filter(e => e.start_date <= KJ.today());
    $('#event_id').insertAdjacentHTML('beforeend', events.map(e => `<option value="${e.id}">${esc(e.title)}</option>`).join(''));
  } catch (e) { console.warn(e); }
  if (/^\d+$/.test(params.get('event') || '')) $('#event_id').value = params.get('event');
  if (id) {
    const r = await store.reviews.get(id).catch(() => null);
    if (!r) return KJ.notFound($('#main'), 'list.html');
    $('h1').textContent = '후기 수정'; document.title = '후기 수정 | ' + KJ.C.siteName; $('[type=submit]', form).textContent = '저장';
    ['title', 'body', 'video_url', 'nickname'].forEach(k => $('#' + k).value = r[k]);
    $('#event_id').value = r.event_id ?? ''; $('#pwHelp').textContent = '글을 쓸 때 정한 비밀번호를 입력해 주세요.';
    $('#cancel').href = 'view.html?id=' + id;
  }
  if ($('#event_id').selectedIndex < 0) $('#event_id').value = '';
  KJ.onSubmit(form, async () => {
    if ($('#website').value) throw new Error('등록하지 못했습니다.');
    const raw = $('#video_url').value.trim(), v = raw && KJ.parseVideo(raw);
    if (raw && !v) throw new Error('유튜브 또는 비메오의 동영상 주소를 확인해 주세요.');
    const r = { event_id: Number($('#event_id').value) || null, title: $('#title').value.trim(), nickname: $('#nickname').value.trim(), body: $('#body').value.trim(), video_url: v ? v.url : '', password: $('#password').value };
    if (!r.title || !r.nickname || !r.body) throw new Error('제목, 별명, 내용을 입력해 주세요.');
    let to = id;
    if (id) await store.reviews.update(id, r); else to = await store.reviews.create(r);
    KJ.flash(id ? '후기를 수정했습니다.' : '후기를 등록했습니다.'); location.href = 'view.html?id=' + to;
  });
})();
