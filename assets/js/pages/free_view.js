(() => {
  const { $, esc, url, store } = KJ, el = $('#view'), id = KJ.idParam(), dlg = $('#pwDlg');
  KJ.run(el, async () => {
    const r = id && await store.reviews.get(id);
    if (!r) return KJ.notFound(el, 'list.html');
    document.title = `${r.title} | ${KJ.C.siteName}`;
    const ev = r.event_id && await store.events.get(r.event_id), v = r.video_url && KJ.parseVideo(r.video_url);
    el.innerHTML = `<h1>${esc(r.title)}</h1><p class="by">${esc(r.nickname)} · ${KJ.stamp(r.created_at)}</p>
      ${ev ? `<p class="linked">참여한 행사 <a href="${url('event/event_detail.html?id=' + ev.id)}">${esc(ev.title)}</a></p>` : ''}
      ${v ? KJ.videoHTML({ ...v, title: '' }) : ''}<div class="body">${KJ.text(r.body)}</div>
      <p class="btns"><a class="btn line" href="list.html">목록으로</a><a class="btn line" href="write.html?id=${r.id}">수정</a><button class="btn line" type="button" id="del">삭제</button></p>`;
    const admin = await KJ.admin, err = $('.error', dlg);
    $('#pwBox').hidden = admin;
    $('#del').onclick = () => { err.textContent = ''; $('#pw').value = ''; dlg.showModal(); };
    const del = async () => {
      if (!admin && !$('#pw').value) { err.textContent = '글 비밀번호를 입력해 주세요.'; return; }
      $('#doDel').disabled = true;
      try { await (admin ? store.reviews.adminRemove(id) : store.reviews.remove(id, $('#pw').value)); KJ.flash('후기를 삭제했습니다.'); location.href = 'list.html'; }
      catch (e) { err.textContent = e.message; }
      $('#doDel').disabled = false;
    };
    $('#doDel').onclick = del;
    $('#pw').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); del(); } };
  });
})();
