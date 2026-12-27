(() => {
  const { $, esc, url } = KJ, el = $('#detail'), id = KJ.idParam();
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  function ics(e) {
    const d = s => s.replaceAll('-', '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KSGI Jeju//Events//KO', 'BEGIN:VEVENT', `UID:event-${e.id}@ksgi-jeju`,
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + d(e.start_date), 'DTEND;VALUE=DATE:' + d(KJ.addDays(e.end_date, 1)),
      'SUMMARY:' + icsText(e.title), 'LOCATION:' + icsText([e.place, e.address].filter(Boolean).join(', ')), 'DESCRIPTION:' + icsText([e.time_text, e.summary, location.href].filter(Boolean).join('\n')), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  KJ.run(el, async () => {
    const e = id && await KJ.store.events.get(id);
    if (!e) return KJ.notFound(el, 'event_list.html');
    document.title = `${e.title} | ${KJ.C.siteName}`;
    const past = KJ.status(e).key === 'past';
    const row = (t, v) => v ? `<dt>${t}</dt><dd>${v}</dd>` : '';
    const q = encodeURIComponent(e.address);
    el.innerHTML = `<div class="detail-top"><div class="poster">${KJ.poster(e)}</div><div>
      <p>${KJ.badge(e)} ${KJ.tags(e)}</p><h1>${esc(e.title)}${e.published ? '' : ' (비공개)'}</h1>${e.summary ? `<p class="lead">${esc(e.summary)}</p>` : ''}
      <dl class="info">${row('날짜', KJ.fmtRange(e))}${row('시간', esc(e.time_text))}${row('장소', esc(e.place) + (e.address ? `<br><small>${esc(e.address)}</small>` : ''))}${row('대상', esc(e.target))}${row('참가비', esc(e.fee))}${row('문의', esc(e.contact))}</dl>
      <p class="btns">${past ? `<a class="btn" href="${url('board/free/write.html?event=' + e.id)}">후기 쓰기</a>` : '<button class="btn" type="button" id="cal">내 캘린더에 추가</button>'}<button class="btn line" type="button" id="share">공유하기</button>
      ${e.address ? `<a class="btn line" target="_blank" rel="noopener" href="https://map.naver.com/p/search/${q}">네이버 지도</a><a class="btn line" target="_blank" rel="noopener" href="https://map.kakao.com/link/search/${q}">카카오맵</a>` : ''}</p>
      <p class="btns admin-only"><a class="btn small" href="event_write.html?id=${e.id}">수정</a><button class="btn small danger" type="button" id="del">삭제</button></p></div></div>
      ${e.videos.length ? `<section><h2>행사 영상</h2><div class="videos${e.videos.length === 1 ? ' one' : ''}">${e.videos.map(KJ.videoHTML).join('')}</div></section>` : ''}
      ${e.body ? `<section class="body"><h2>행사 소개</h2>${KJ.text(e.body)}</section>` : ''}
      <section id="rv"></section><p class="btns"><a class="btn line" href="event_list.html">목록으로</a></p>`;
    KJ.hydrate(el);
    if ($('#cal')) $('#cal').onclick = () => {
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([ics(e)], { type: 'text/calendar' }));
      a.href = u; a.download = '행사일정.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    };
    $('#share').onclick = async () => {
      try {
        if (navigator.share) await navigator.share({ title: e.title, text: e.summary, url: location.href });
        else { await navigator.clipboard.writeText(location.href); KJ.toast('주소를 복사했습니다.'); }
      } catch (x) { if (x.name !== 'AbortError') KJ.toast('공유하지 못했습니다. 주소창의 주소를 복사해 주세요.'); }
    };
    $('#del').onclick = async () => {
      if (!confirm(`'${e.title}' 행사를 삭제할까요?\n올린 포스터와 동영상도 함께 지워지며 되돌릴 수 없습니다.`)) return;
      try { await KJ.store.events.remove(e); KJ.flash('행사를 삭제했습니다.'); location.href = 'event_list.html'; } catch (x) { KJ.toast(x.message); }
    };
    if (e.start_date <= KJ.today()) {
      const { rows, total } = await KJ.store.reviews.list({ eventId: e.id, size: 5 });
      $('#rv').innerHTML = `<div class="block-head"><h2>참여 후기${total ? ' ' + total : ''}</h2><a href="${url('board/free/write.html?event=' + e.id)}">후기 쓰기</a></div><ul class="lines">${rows.map(r => `<li><a href="${url('board/free/view.html?id=' + r.id)}"><strong>${esc(r.title)}</strong><span>${esc(r.nickname)}</span></a></li>`).join('') || '<li class="none">첫 후기를 남겨 주세요.</li>'}</ul>`;
    }
  });
})();
