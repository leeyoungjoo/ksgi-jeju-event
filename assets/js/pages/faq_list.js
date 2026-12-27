(() => {
  const { $, esc } = KJ, cat = KJ.params.get('category') || '';
  $('#cats').innerHTML = ['', '행사 참여', '방문·교통', '커뮤니티', '기타'].map(c => `<a href="list.html${c ? '?category=' + encodeURIComponent(c) : ''}"${c === cat ? ' aria-current="true"' : ''}>${c || '전체'}</a>`).join('');
  KJ.run($('#list'), async () => {
    const rows = (await KJ.store.faqs.list()).filter(r => !cat || r.category === cat);
    $('#list').innerHTML = rows.map(r => `<details><summary><span>${esc(r.category)}</span><strong>${esc(r.title)}</strong></summary><div>${KJ.text(r.body)}<a href="view.html?id=${r.id}">이 안내만 보기</a></div></details>`).join('') || KJ.empty('등록된 안내가 없습니다.');
  });
})();
