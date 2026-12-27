/* 사이트 설정: 이 파일만 고치면 모든 페이지에 반영됩니다. */
globalThis.KJ_CONFIG = {
  // Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)의 firebaseConfig 값.
  // 비워 두면 '체험 모드'로 동작합니다. 이 값들은 공개되어도 되는 값이며, 권한은 firebase/firestore.rules가 지킵니다.
  firebase: {
    apiKey: 'AIzaSyC19O_Fbu8WHY4pxLfCwWY_nuQhPNESoas',
    authDomain: 'ksgi-jeju-event.firebaseapp.com',
    projectId: 'ksgi-jeju-event',
    appId: '1:359567151192:web:f26768f8769c557eba3a2d'
  },

  // 직접 올리는 동영상 1개의 최대 크기(MB). Vercel Blob 무료 저장 공간(1GB)을 아끼기 위한 값입니다.
  maxVideoMB: 50,

  // 오시는길 지도에 쓰는 카카오 JavaScript 키(카카오 디벨로퍼스 > 앱 > 플랫폼 키). 공개되어도 되는 값이며, 등록한 도메인에서만 동작합니다.
  // 비워 두면 구글 지도가 나옵니다.
  kakaoMapKey: '',

  siteName: '한국SGI 제주',
  address: '제주특별자치도 제주시 임항로 258 (건입동)',
  mapQuery: '제주시 임항로 258',
  phone: '064-758-7480',
  officialSite: 'https://ksgi.or.kr/index.ksgi'
};
