-- 한국SGI 제주 행사 사이트 데이터베이스
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 한 번 실행하세요.

create extension if not exists pgcrypto with schema extensions;

-- ───────── 관리자 ─────────
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;  -- 정책 없음 = API로 접근 불가

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- ───────── 행사 ─────────
create table public.events (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 100),
  keywords text[] not null check (cardinality(keywords) > 0 and keywords <@ array['평화','문화','교육','나눔']),
  start_date date not null,
  end_date date not null,
  time_text text not null default '',
  place text not null default '',
  address text not null default '',
  target text not null default '',
  fee text not null default '',
  contact text not null default '',
  summary text not null default '',
  body text not null default '',
  poster text not null default '',
  videos jsonb not null default '[]' check (jsonb_typeof(videos) = 'array'),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index on public.events (start_date);
alter table public.events enable row level security;
create policy "공개 행사 조회" on public.events for select using (published or public.is_admin());
create policy "관리자 등록" on public.events for insert to authenticated with check (public.is_admin());
create policy "관리자 수정" on public.events for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "관리자 삭제" on public.events for delete to authenticated using (public.is_admin());

-- ───────── 이용안내 ─────────
create table public.faqs (
  id bigint generated always as identity primary key,
  category text not null check (category in ('행사 참여','방문·교통','커뮤니티','기타')),
  title text not null check (char_length(title) between 1 and 100),
  body text not null check (char_length(body) between 1 and 5000),
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);
alter table public.faqs enable row level security;
create policy "이용안내 조회" on public.faqs for select using (true);
create policy "관리자 등록" on public.faqs for insert to authenticated with check (public.is_admin());
create policy "관리자 수정" on public.faqs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "관리자 삭제" on public.faqs for delete to authenticated using (public.is_admin());

-- API 접근 권한 (실제 허용 범위는 위 정책이 결정)
grant select on public.events, public.faqs to anon, authenticated;
grant insert, update, delete on public.events, public.faqs to authenticated;
revoke all on public.admins from anon, authenticated;

-- ───────── 행사후기 (비회원 작성, 글마다 비밀번호) ─────────
create table public.reviews (
  id bigint generated always as identity primary key,
  event_id bigint references public.events(id) on delete set null,
  title text not null check (char_length(title) between 1 and 100),
  nickname text not null check (char_length(nickname) between 1 and 20),
  body text not null check (char_length(body) between 1 and 5000),
  video_url text not null default '' check (video_url = '' or video_url ~ '^https://([a-z]+\.)?(youtube\.com|youtu\.be|vimeo\.com)/'),
  password_hash text not null,
  created_at timestamptz not null default now()
);
create index on public.reviews (event_id);
create index on public.reviews (created_at desc);
alter table public.reviews enable row level security;
create policy "후기 조회" on public.reviews for select using (true);
create policy "관리자 삭제" on public.reviews for delete to authenticated using (public.is_admin());
-- 비밀번호 해시는 누구에게도 내려주지 않고, 쓰기는 아래 함수로만 허용
revoke all on public.reviews from anon, authenticated;
grant select (id, event_id, title, nickname, body, video_url, created_at) on public.reviews to anon, authenticated;
grant delete on public.reviews to authenticated;

create function public.create_review(p_event_id bigint, p_title text, p_nickname text, p_body text, p_video_url text, p_password text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare new_id bigint;
begin
  if char_length(coalesce(p_password,'')) not between 6 and 50 then raise exception '비밀번호는 6자 이상이어야 합니다.'; end if;
  -- 도배 방지: 사이트 전체 10분 30건
  if (select count(*) from public.reviews where created_at > now() - interval '10 minutes') >= 30 then
    raise exception '지금은 글이 너무 많이 등록되고 있습니다. 잠시 후 다시 시도해 주세요.';
  end if;
  insert into public.reviews (event_id, title, nickname, body, video_url, password_hash)
  values (p_event_id, trim(p_title), trim(p_nickname), trim(p_body), coalesce(p_video_url,''),
          extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
  returning id into new_id;
  return new_id;
end $$;

create function public.update_review(p_id bigint, p_event_id bigint, p_title text, p_nickname text, p_body text, p_video_url text, p_password text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.reviews set event_id = p_event_id, title = trim(p_title), nickname = trim(p_nickname),
         body = trim(p_body), video_url = coalesce(p_video_url,'')
   where id = p_id and password_hash = extensions.crypt(p_password, password_hash);
  return found;
end $$;

create function public.delete_review(p_id bigint, p_password text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from public.reviews where id = p_id and password_hash = extensions.crypt(p_password, password_hash);
  return found;
end $$;

-- ───────── 포스터·동영상 파일 보관함 ─────────
insert into storage.buckets (id, name, public, allowed_mime_types)
values ('media', 'media', true, array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']);
create policy "관리자 파일 등록" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "관리자 파일 조회" on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "관리자 파일 삭제" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ───────── 처음 들어갈 내용 ─────────
insert into public.events (title, keywords, start_date, end_date, time_text, place, address, target, fee, contact, summary, body) values
('변혁의 첫걸음 - 인권교육의 힘 展', array['평화','교육'], '2026-11-20', '2026-12-05',
 '오전 11시 ~ 오후 5시 (11월 21·24·25·28일, 12월 1일은 오후 9시까지)', '서제주희망문화회관 3층 전시실', '제주시 월광로 59',
 '', '무료', '',
 '세계인권선언부터 각국의 인권교육 사례까지 15개 패널로 살펴본 순회 전시입니다.',
 E'1948년 세계인권선언 채택을 비롯한 인권 보호의 발자취를 돌아보고, 튀르키예·포르투갈·부르키나파소·페루의 인권교육 실천 사례를 15개 패널로 소개했습니다.\n\n정부와 시민사회의 역할을 짚고, 개인이 일상에서 실천할 수 있는 방법도 함께 제안했습니다.\n\n이 전시는 유엔 인권교육훈련선언 채택 5주년을 기념해 제작되어 2017년 스위스 제네바 유엔 유럽본부에서 처음 공개된 순회 전시입니다. 제주4·3의 아픔을 간직한 제주에서 평화와 인권의 가치를 지역사회와 나누고자 마련했습니다.');

insert into public.faqs (category, title, body, sort_order) values
('행사 참여','행사 일정은 어디에서 확인하나요?', E'행사안내 메뉴에서 예정된 행사와 지난 행사를 모두 볼 수 있습니다.\n평화·문화·교육·나눔 키워드를 누르면 원하는 분야만 모아 볼 수 있습니다.', 10),
('행사 참여','참가 대상과 참가비는 어떻게 되나요?', E'행사마다 다릅니다. 행사 상세 화면의 ''대상''과 ''참가비'' 항목을 확인해 주세요.\n표시되지 않은 내용은 064-758-7480으로 문의해 주세요.', 20),
('방문·교통','한국SGI 제주는 어디에 있나요?', E'제주특별자치도 제주시 임항로 258 (건입동)입니다.\nSGI > 오시는길 메뉴에서 지도와 길찾기를 이용할 수 있습니다. 행사 장소는 행사마다 다를 수 있으니 상세 화면을 꼭 확인해 주세요.', 30),
('방문·교통','주차할 수 있나요?', E'주차 가능 여부는 행사 장소와 규모에 따라 달라집니다. 방문 전에 064-758-7480으로 확인해 주세요.', 40),
('커뮤니티','행사후기는 누구나 쓸 수 있나요?', E'네. 회원가입 없이 별명과 비밀번호만 입력하면 글을 남길 수 있습니다.\n비밀번호는 글을 고치거나 지울 때 필요하니 꼭 기억해 주세요.', 50),
('커뮤니티','후기에 동영상을 올릴 수 있나요?', E'유튜브나 비메오에 올린 영상의 주소를 글쓰기 화면에 붙여 넣으면 후기에서 바로 재생됩니다.', 60);
