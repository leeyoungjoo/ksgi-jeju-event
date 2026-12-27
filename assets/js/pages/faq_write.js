(async () => {
  const { $, store } = KJ, form = $('#form'), id = KJ.idParam(), F = ['category', 'title', 'body', 'sort_order'];
  if (!(await KJ.requireAdmin())) return;
  if (id) {
    const r = await store.faqs.get(id).catch(() => null);
    if (!r) return KJ.notFound($('#main'), 'list.html');
    $('h1').textContent = '안내 수정'; F.forEach(k => $('#' + k).value = r[k]);
  }
  form.hidden = false;
  KJ.onSubmit(form, async () => {
    const r = {}; F.forEach(k => r[k] = $('#' + k).value.trim()); r.sort_order = Number(r.sort_order) || 0;
    if (!r.title || !r.body) throw new Error('질문과 답변을 입력해 주세요.');
    if (id) r.id = id;
    const to = await store.faqs.save(r); KJ.flash('안내를 저장했습니다.'); location.href = 'view.html?id=' + to;
  });
})();
