(async () => {
  const { $, esc, url, store } = KJ;
  const next = $('#next'), latest = $('#latest');
  const showLatest = () => { const s = latest.closest('section'); s.classList.remove('wait'); KJ.reveal(s); };
  KJ.run(latest, async () => {
    const all = await store.events.list().catch(e => { next.innerHTML = '<p>행사 일정을 불러오지 못했습니다.</p>'; showLatest(); throw e; });
    const open = all.filter(e => KJ.status(e).key !== 'past').sort((a, b) => a.start_date.localeCompare(b.start_date));
    const past = all.filter(e => KJ.status(e).key === 'past');
    if (open[0]) {
      const e = open[0], p = KJ.parts(e.start_date);
      next.innerHTML = `<a href="${url('event/event_detail.html?id=' + e.id)}"><span class="date"><b>${p.m}.${p.d}</b>${p.w}요일</span>
        <span class="what">${KJ.badge(e)}<strong>${esc(e.title)}</strong><span>${esc([e.time_text, e.place].filter(Boolean).join(' · '))}</span></span><span class="go">자세히 보기</span></a>`;
    } else next.innerHTML = '<p>새 행사를 준비하고 있습니다.</p>';
    const show = [...open.slice(1), ...past].slice(0, 3);
    latest.innerHTML = (show.length ? show : open.slice(0, 1)).map(KJ.eventCard).join('') || `<li class="wide">${KJ.empty('등록된 행사가 없습니다.')}</li>`;
    KJ.hydrate(latest); showLatest();
    const v = all.find(e => e.videos.length);
    if (v) {
      $('#videoSec').hidden = false;
      $('#video').innerHTML = `${KJ.videoHTML(v.videos[0])}<div>${KJ.tags(v)}<h3>${esc(v.title)}</h3><p>${esc(v.summary)}</p><a class="btn line" href="${url('event/event_detail.html?id=' + v.id)}">행사 보기</a></div>`;
      KJ.hydrate($('#video'));
    }
  });
  KJ.run($('#reviews'), async () => {
    const { rows } = await store.reviews.list({ size: 4 });
    $('#reviews').innerHTML = rows.map(r => `<li><a href="${url('board/free/view.html?id=' + r.id)}"><strong>${esc(r.title)}</strong><span>${KJ.stamp(r.created_at)}</span></a></li>`).join('') || '<li class="none">등록된 후기가 없습니다.</li>';
  });
  KJ.run($('#faqs'), async () => {
    const rows = await store.faqs.list();
    $('#faqs').innerHTML = rows.slice(0, 4).map(r => `<li><a href="${url('board/faq/view.html?id=' + r.id)}"><strong>${esc(r.title)}</strong></a></li>`).join('') || '<li class="none">등록된 안내가 없습니다.</li>';
  });
})();
