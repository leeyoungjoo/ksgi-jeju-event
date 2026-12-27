KJ.$('#copyAddr').onclick = async () => {
  try { await navigator.clipboard.writeText(KJ.C.address); KJ.toast('주소를 복사했습니다.'); }
  catch (e) { KJ.toast('복사하지 못했습니다. 주소를 길게 눌러 복사해 주세요.'); }
};

/* 카카오 지도. 키가 없거나 불러오지 못하면 구글 지도로 대신한다 */
(() => {
  const { $, C, esc } = KJ, box = $('#map');
  let done = false;
  const google = why => {
    if (done) return;
    done = true;
    if (why) console.warn('카카오 지도:', why);
    box.innerHTML = `<iframe title="한국SGI 제주 위치 지도" src="https://www.google.com/maps?q=${encodeURIComponent(C.mapQuery)}&hl=ko&z=16&output=embed"></iframe>`;
  };
  if (!C.kakaoMapKey) return google();
  const s = document.createElement('script');
  s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(C.kakaoMapKey)}&libraries=services&autoload=false`;
  s.onerror = () => google('키 또는 도메인 등록을 확인하세요.');
  s.onload = () => kakao.maps.load(() => {
    const M = kakao.maps;
    new M.services.Geocoder().addressSearch(C.mapQuery, (rows, status) => {
      if (done) return;
      if (status !== M.services.Status.OK) return google('주소를 찾지 못했습니다. ' + status);
      done = true;
      const pos = new M.LatLng(rows[0].y, rows[0].x);
      const map = new M.Map(box, { center: pos, level: 3, scrollwheel: false });
      map.addControl(new M.ZoomControl(), M.ControlPosition.RIGHT);
      new M.Marker({ map, position: pos, title: C.siteName });
      new M.CustomOverlay({ map, position: pos, yAnchor: 1, content: `<div class="pin">${esc(C.siteName)}</div>` });
      addEventListener('resize', () => { map.relayout(); map.setCenter(pos); });
    });
  });
  document.head.append(s);
  setTimeout(() => google('응답이 없습니다.'), 8000);
})();
