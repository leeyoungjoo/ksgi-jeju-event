(() => {
  const { $, esc, params } = KJ, SIZE = 10, q = (params.get('q') || '').trim(), page = Math.max(1, parseInt(params.get('page')) || 1);
  const href = (n, s = q) => { const p = new URLSearchParams(); if (s) p.set('q', s); if (n > 1) p.set('page', n); return 'list.html' + (p.size ? '?' + p : ''); };
  $('#q').value = q;
  $('#search').onsubmit = e => { e.preventDefault(); location.href = href(1, $('#q').value.trim()); };
  KJ.run($('#list'), async () => {
    const [{ rows, total }, events] = await Promise.all([KJ.store.reviews.list({ page, size: SIZE, q }), KJ.store.events.list()]);
    const name = Object.fromEntries(events.map(e => [e.id, e.title]));
    $('#count').textContent = `후기 ${total}건`;
    $('#list').innerHTML = rows.map(r => `<li><a href="view.html?id=${r.id}"><span class="t"><strong>${esc(r.title)}</strong>${name[r.event_id] ? `<em>${esc(name[r.event_id])}</em>` : ''}</span>${r.video_url ? '<span class="has-video">영상</span>' : ''}<span>${esc(r.nickname)}</span><span>${KJ.stamp(r.created_at)}</span></a></li>`).join('') || `<li class="none">${q ? '검색 결과가 없습니다.' : '첫 후기를 남겨 주세요.'}</li>`;
    $('#pager').innerHTML = KJ.pager(page, Math.ceil(total / SIZE), n => href(n));
  });
})();
