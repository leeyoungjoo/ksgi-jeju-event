# 한국SGI 제주 행사 홍보 사이트

`index.html`을 브라우저로 열면 바로 볼 수 있습니다. 빌드 과정은 없습니다. `main` 브랜치에 푸시하면 정식 주소(https://ksgi-jeju-event.vercel.app)에 자동 반영되고, 다른 브랜치에 푸시하면 Vercel에 미리보기만 만들어집니다.

## 페이지

| 메뉴 | 주소 |
| --- | --- |
| 메인 | `/index.html` |
| SGI 소개 / 오시는길 | `/sgi/about.html`, `/sgi/contact_us.html` |
| 행사안내 | `/event/event_list.html`, `/event/event_detail.html?id=번호` |
| 행사 등록·수정 (관리자) | `/event/event_write.html` |
| 행사후기 (쓰기는 관리자) | `/board/free/list.html`, `write.html`, `view.html` |
| 이용안내 (쓰기는 관리자) | `/board/faq/list.html`, `write.html`, `view.html` |
| 관리자 로그인 | `/admin/login.html` (모든 페이지 맨 아래 '관리자') |

## 두 가지 동작 모드

- **체험 모드** (현재): 등록한 행사·후기·동영상이 **그 브라우저에만** 저장됩니다. 다른 사람에게는 보이지 않습니다. `[예시]` 행사는 실제 행사가 아닙니다.
- **운영 모드**: 아래처럼 Firebase를 연결하면 모두가 같은 내용을 봅니다. 예시 행사와 안내 띠는 사라집니다.

글(행사·후기·이용안내)은 Firebase Firestore에, 직접 올린 포스터·동영상 파일은 Vercel Blob에 저장합니다. Firebase의 파일 저장소는 유료(Blaze) 요금제에서만 쓸 수 있기 때문입니다.

## 운영 모드로 바꾸기

[Firebase 콘솔](https://console.firebase.google.com)에서:

1. 프로젝트를 만듭니다. 요금제는 무료(Spark) 그대로 둡니다. Google 애널리틱스는 꺼도 됩니다.
2. Firestore Database를 만듭니다. 위치는 `asia-northeast3 (서울)`, 모드는 '프로덕션 모드'.
3. Firestore의 '규칙' 탭에 `firebase/firestore.rules` 전체를 붙여 넣고 게시합니다.
4. Authentication > 로그인 방법에서 **이메일/비밀번호**만 켭니다.
5. Authentication > 사용자에서 관리자 이메일과 비밀번호를 추가하고, 만들어진 **사용자 UID**를 복사합니다.
6. Firestore의 '데이터' 탭에서 컬렉션 `admins`를 만들고, 문서 ID에 그 UID를 넣어 저장합니다. 필드는 비워도 됩니다.
7. 프로젝트 설정 > 내 앱에서 웹 앱을 추가하고, 나오는 `firebaseConfig` 값을 `assets/js/config.js`에 넣습니다. 공개되어도 되는 값입니다. (서비스 계정 키는 넣지 마세요.)

Vercel에서:

8. 프로젝트의 Storage에서 **공개(Public) Blob 저장소**를 만들어 연결하고 다시 배포합니다. `BLOB_READ_WRITE_TOKEN`이 자동으로 등록됩니다. 연결 전에도 유튜브·비메오 주소 등록은 됩니다.

마지막으로 사이트에 관리자로 로그인해 행사안내 화면의 '기본 내용 넣기'를 누르면 인권교육 전시와 이용안내가 등록됩니다.

## 동영상

- 행사: 유튜브·비메오 주소, 또는 MP4·WebM·MOV 파일. 여러 개 등록할 수 있습니다.
- 파일은 1개 50MB까지입니다. `config.js`의 `maxVideoMB`로 바꿀 수 있지만, Vercel 무료 저장 공간은 전체 1GB입니다. 긴 영상은 유튜브를 권합니다.
- 후기: 유튜브·비메오 주소를 넣을 수 있습니다.

## 내용 세트 (이미지+글)

행사 상세 내용, 행사후기, 이용안내는 이미지와 글을 한 세트로 묶어 최대 20세트까지 등록합니다. 세트마다 이미지나 글 하나만 넣어도 됩니다. 이미지는 1개 10MB까지이며 Vercel Blob에 저장됩니다. 글은 모두 합쳐 행사 10,000자, 후기·이용안내 5,000자까지입니다.

데이터에는 `sets`(`[{ image, text }]`)로 저장하고, `body`에는 글만 이어 붙여 함께 둡니다. Firestore 규칙은 바꾸지 않아도 됩니다.

## 고치는 곳

- 전화번호·주소: `assets/js/config.js`, `sgi/contact_us.html`, `board/faq/list.html`
- 메뉴·머리말·꼬리말: `assets/js/common.js`
- 색·글꼴: `assets/css/style.css`

## SNS 공유

공유할 때 나오는 대표 이미지는 `assets/img/share.jpg`(1200×630), 제목과 설명은 각 HTML의 `og:title`, `og:description`입니다. 정식 주소가 바뀌면 `og:image`와 `og:url`의 주소도 함께 바꿔야 합니다. 대표 이미지를 바꿀 때는 `og:image` 끝의 `?v=` 숫자를 올려야 SNS가 새 이미지를 다시 가져갑니다.

행사 주소를 공유하면 대표 이미지는 그대로이고, 제목과 설명만 행사명·기간·장소·한 줄 소개(없으면 상세 내용)로 나옵니다. SNS가 미리보기를 요청할 때만 `middleware.js`가 넣어 주며, 행사 주소 끝에 `&share=1`을 붙여 열면 브라우저에서도 결과를 확인할 수 있습니다.

## 글꼴

제목과 본문 모두 Pretendard입니다. SIL OFL이며 라이선스 파일은 `assets/fonts/pretendard`에 있습니다.
