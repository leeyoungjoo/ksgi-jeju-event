(() => {
  const { $, esc, url, store } = KJ, el = $('#view'), id = KJ.idParam();
  KJ.run(el, async () => {
    const r = id && await store.reviews.get(id);
    if (!r) return KJ.notFound(el, 'list.html');
    document.title = `${r.title} | ${KJ.C.siteName}`;
    const ev = r.event_id && await store.events.get(r.event_id), v = r.video_url && KJ.parseVideo(r.video_url);
    el.innerHTML = `<h1>${esc(r.title)}</h1><p class="by">${esc(r.nickname)} · ${KJ.stamp(r.created_at)}</p>
      ${ev ? `<p class="linked">관련 행사 <a href="${url('event/event_detail.html?id=' + esc(ev.id))}">${esc(ev.title)}</a></p>` : ''}
      ${v ? KJ.videoHTML({ ...v, title: '' }) : ''}<div class="body">${KJ.bodyHTML(r)}</div>
      <p class="btns"><a class="btn line" href="list.html">목록으로</a><a class="btn admin-only" href="write.html?id=${esc(r.id)}">수정</a><button class="btn danger admin-only" type="button" id="del">삭제</button></p>`;
    KJ.hydrate(el);
    $('#del').onclick = async () => {
      if (!confirm('이 후기를 삭제할까요? 되돌릴 수 없습니다.')) return;
      try { await store.reviews.remove(r); KJ.flash('후기를 삭제했습니다.'); location.href = 'list.html'; } catch (e) { KJ.toast(e.message); }
    };
  });
})();
