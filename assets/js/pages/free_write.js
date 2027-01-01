(async () => {
  const { $, esc, store, params } = KJ, form = $('#form'), id = KJ.idParam();
  if (!(await KJ.requireAdmin())) return;
  try {
    const events = (await store.events.list()).filter(e => e.start_date <= KJ.today());
    $('#event_id').insertAdjacentHTML('beforeend', events.map(e => `<option value="${e.id}">${esc(e.title)}</option>`).join(''));
  } catch (e) { console.warn(e); }
  if (params.get('event')) $('#event_id').value = params.get('event');
  $('#nickname').value = KJ.C.siteName;
  let old = null;
  if (id) {
    const r = old = await store.reviews.get(id).catch(() => null);
    if (!r) return KJ.notFound($('#main'), 'list.html');
    $('h1').textContent = '후기 수정'; document.title = '후기 수정 | ' + KJ.C.siteName; $('[type=submit]', form).textContent = '저장';
    ['title', 'video_url', 'nickname'].forEach(k => $('#' + k).value = r[k]);
    $('#event_id').value = r.event_id ?? '';
    $('#cancel').href = 'view.html?id=' + id;
  }
  if ($('#event_id').selectedIndex < 0) $('#event_id').value = '';
  const sets = KJ.setEditor($('#sets'), old, 5000);
  form.hidden = false;
  KJ.onSubmit(form, async () => {
    const raw = $('#video_url').value.trim(), v = raw && KJ.parseVideo(raw);
    if (raw && !v) throw new Error('유튜브 또는 비메오의 동영상 주소를 확인해 주세요.');
    const r = { event_id: $('#event_id').value || null, title: $('#title').value.trim(), nickname: $('#nickname').value.trim(), video_url: v ? v.url : '' };
    if (!sets.check() || !r.title || !r.nickname) throw new Error('제목, 작성자, 내용을 입력해 주세요.');
    if (id) r.id = id;
    const to = await KJ.withUploads($('[type=submit]', form), async send => store.reviews.save({ ...r, ...await sets.collect(send) }, old));
    KJ.flash(id ? '후기를 수정했습니다.' : '후기를 등록했습니다.'); location.href = 'view.html?id=' + to;
  });
})();
