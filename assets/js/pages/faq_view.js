(() => {
  const { $, esc, store } = KJ, el = $('#view'), id = KJ.idParam();
  KJ.run(el, async () => {
    const r = id && await store.faqs.get(id);
    if (!r) return KJ.notFound(el, 'list.html');
    document.title = `${r.title} | ${KJ.C.siteName}`;
    el.innerHTML = `<p class="by">${esc(r.category)}</p><h1>${esc(r.title)}</h1><div class="body">${KJ.bodyHTML(r)}</div>
      <p class="btns"><a class="btn line" href="list.html">목록으로</a><a class="btn admin-only" href="write.html?id=${r.id}">수정</a><button class="btn danger admin-only" type="button" id="del">삭제</button></p>`;
    KJ.hydrate(el);
    $('#del').onclick = async () => {
      if (!confirm('이 안내를 삭제할까요? 되돌릴 수 없습니다.')) return;
      try { await store.faqs.remove(r); KJ.flash('안내를 삭제했습니다.'); location.href = 'list.html'; } catch (e) { KJ.toast(e.message); }
    };
  });
})();
