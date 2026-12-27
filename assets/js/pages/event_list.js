(() => {
  const { $, params, esc } = KJ, SIZE = 9;
  const f = { when: ['past', 'all'].includes(params.get('when')) ? params.get('when') : 'open', keyword: KJ.KEYWORDS.includes(params.get('keyword')) ? params.get('keyword') : '', q: (params.get('q') || '').trim() };
  const page = Math.max(1, parseInt(params.get('page')) || 1);
  const href = o => { const n = { ...f, page: 1, ...o }, p = new URLSearchParams(); if (n.when !== 'open') p.set('when', n.when); if (n.keyword) p.set('keyword', n.keyword); if (n.q) p.set('q', n.q); if (n.page > 1) p.set('page', n.page); return 'event_list.html' + (p.size ? '?' + p : ''); };
  const link = (t, o, on) => `<a href="${esc(href(o))}"${on ? ' aria-current="true"' : ''}>${t}</a>`;
  $('#when').innerHTML = [['예정·진행', 'open'], ['지난 행사', 'past'], ['전체', 'all']].map(([t, w]) => link(t, { when: w }, f.when === w)).join('');
  $('#kw').innerHTML = link('전체', { keyword: '' }, !f.keyword) + KJ.KEYWORDS.map(k => link(k + ' 행사', { keyword: k }, f.keyword === k)).join('');
  $('#q').value = f.q;
  $('#search').onsubmit = e => { e.preventDefault(); location.href = href({ q: $('#q').value.trim() }); };
  KJ.run($('#list'), async () => {
    const q = f.q.toLowerCase();
    const all = await KJ.store.events.list();
    const rows = all.filter(e => {
      const past = KJ.status(e).key === 'past';
      return (f.when === 'all' || (f.when === 'past') === past) && (!f.keyword || e.keywords.includes(f.keyword)) && (!q || (e.title + ' ' + e.place + ' ' + e.summary).toLowerCase().includes(q));
    });
    if (f.when === 'open') rows.sort((a, b) => a.start_date.localeCompare(b.start_date));
    $('#count').textContent = `행사 ${rows.length}건`;
    $('#list').innerHTML = rows.slice((page - 1) * SIZE, page * SIZE).map(KJ.eventCard).join('') || `<li class="wide">${KJ.empty('조건에 맞는 행사가 없습니다.', '다른 키워드를 고르거나 지난 행사를 확인해 보세요.', `<a class="btn line" href="event_list.html?when=all">전체 행사 보기</a>`)}</li>`;
    $('#pager').innerHTML = KJ.pager(page, Math.ceil(rows.length / SIZE), n => href({ page: n }));
    KJ.hydrate($('#list'));
    if (!all.length && !KJ.store.demo && await KJ.admin) {
      $('#list').insertAdjacentHTML('beforeend', `<li class="wide"><button class="btn" type="button" id="basics">기본 내용 넣기</button> 인권교육 전시와 자주 묻는 안내를 한 번에 등록합니다.</li>`);
      $('#basics').onclick = async ev => { ev.target.disabled = true; try { await KJ.store.importBasics(); KJ.flash('기본 내용을 등록했습니다.'); location.reload(); } catch (e) { KJ.toast(e.message); ev.target.disabled = false; } };
    }
  });
})();
