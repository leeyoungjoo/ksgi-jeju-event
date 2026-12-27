# 한국SGI 제주 행사 홍보 사이트

`index.html`을 브라우저로 열면 바로 볼 수 있습니다. 빌드 과정은 없습니다.

## 페이지

| 메뉴 | 주소 |
| --- | --- |
| 메인 | `/index.html` |
| SGI 소개 / 오시는길 | `/sgi/about.html`, `/sgi/contact_us.html` |
| 행사안내 | `/event/event_list.html`, `/event/event_detail.html?id=번호` |
| 행사 등록·수정 (관리자) | `/event/event_write.html` |
| 행사후기 | `/board/free/list.html`, `write.html`, `view.html` |
| 이용안내 (쓰기는 관리자) | `/board/faq/list.html`, `write.html`, `view.html` |
| 관리자 로그인 | `/admin/login.html` (모든 페이지 맨 아래 '관리자') |

## 두 가지 동작 모드

- **체험 모드** (현재): 등록한 행사·후기·동영상이 **그 브라우저에만** 저장됩니다. 다른 사람에게는 보이지 않습니다. `[예시]` 행사는 실제 행사가 아닙니다.
- **운영 모드**: 아래처럼 Supabase를 연결하면 모두가 같은 내용을 봅니다. 예시 행사와 안내 띠는 사라집니다.

## 운영 모드로 바꾸기

1. [Supabase](https://supabase.com)에서 이 사이트 전용 프로젝트를 만듭니다.
2. SQL Editor에 `supabase/schema.sql` 전체를 붙여 넣고 한 번 실행합니다.
3. Authentication > Users에서 관리자 계정을 만들고, SQL Editor에서 관리자로 지정합니다.
   ```sql
   insert into public.admins select id from auth.users where email = '관리자이메일';
   ```
4. Authentication 설정에서 일반 회원가입(Allow new users to sign up)을 끕니다.
5. `assets/js/config.js`에 프로젝트 URL과 **공개용(publishable/anon)** 키를 넣습니다. `secret`/`service_role` 키는 절대 넣지 마세요.
6. 사이트 폴더를 Vercel 같은 정적 호스팅에 올립니다. `vercel.json`에 보안 설정이 들어 있습니다.

## 동영상

- 행사: 유튜브·비메오 주소, 또는 MP4·WebM·MOV 파일. 여러 개 등록할 수 있습니다.
- 파일은 1개 50MB까지입니다. `config.js`의 `maxVideoMB`와 Supabase의 파일 한도를 함께 바꾸면 늘릴 수 있습니다. 긴 영상은 유튜브를 권합니다.
- 후기: 유튜브·비메오 주소만 받습니다. (비회원 파일 업로드는 악용 위험 때문에 막았습니다.)

## 고치는 곳

- 전화번호·주소: `assets/js/config.js`, `sgi/contact_us.html`, `board/faq/list.html`
- 메뉴·머리말·꼬리말: `assets/js/common.js`
- 색·글꼴: `assets/css/style.css`

## 글꼴

제목은 제주한라산체를 웹용으로 줄인 것(`tamna-title`), 본문은 Pretendard입니다. 둘 다 SIL OFL이며 라이선스 파일은 `assets/fonts`에 있습니다.
