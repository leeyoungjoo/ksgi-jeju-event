(() => {
  const { $, store } = KJ, next = KJ.params.get('next') || '';
  const to = KJ.url(/^(event|board)\/[\w/.]+\.html(\?id=[\w-]+)?$/.test(next) ? next : 'event/event_list.html');
  KJ.admin.then(a => { if (a) location.replace(to); });
  if (store.demo) { $('#creds').remove(); $('#demoNote').hidden = false; $('[type=submit]').textContent = '관리자 화면 체험하기'; }
  KJ.onSubmit($('#form'), async () => { await store.login($('#email')?.value.trim(), $('#password')?.value); KJ.flash('관리자로 로그인했습니다.'); location.href = to; });
})();
