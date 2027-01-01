(() => {
  const { $, esc } = KJ, cat = KJ.params.get('category') || '';
  $('#cats').innerHTML = ['', '행사 참여', '방문·교통', '커뮤니티', '기타'].map(c => `<a href="list.html${c ? '?category=' + encodeURIComponent(c) : ''}"${c === cat ? ' aria-current="true"' : ''}>${c || '전체'}</a>`).join('');
  KJ.run($('#list'), async () => {
    const all = await KJ.store.faqs.list();
    const rows = all.filter(r => !cat || r.category === cat);
    $('#list').innerHTML = rows.map(r => `<details><summary><span>${esc(r.category)}</span><strong>${esc(r.title)}</strong></summary><div>${KJ.bodyHTML(r)}<a href="view.html?id=${r.id}">이 안내만 보기</a></div></details>`).join('') || KJ.empty('등록된 안내가 없습니다.');
    KJ.hydrate($('#list'));
    if (!all.length && !KJ.store.demo && await KJ.admin) {
      $('#list').insertAdjacentHTML('beforeend', `<p class="btns"><button class="btn" type="button" id="basics">기본 내용 넣기</button> 인권교육 전시와 자주 묻는 안내를 한 번에 등록합니다.</p>`);
      $('#basics').onclick = async ev => { ev.target.disabled = true; try { await KJ.store.importBasics(); KJ.flash('기본 내용을 등록했습니다.'); location.reload(); } catch (e) { KJ.toast(e.message); ev.target.disabled = false; } };
    }
  });
})();
