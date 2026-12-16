-- =====================================================================
-- 美容室FAQ Bot：最初のテーブル作成（1店舗専用）
-- Supabase の SQL Editor に貼り付けて実行します。
-- =====================================================================


-- ---------------------------------------------------------------------
-- 共通の仕組み：データを更新したら updated_at（更新日時）を自動で今の時刻にする
-- （毎回プログラム側で時刻を入れなくて済むようにするため）
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 1. salon_info：店舗情報（データは1行だけ）
--    id を「必ず1」に固定することで、2行目が作られないようにしている
-- ---------------------------------------------------------------------
create table public.salon_info (
  id             smallint primary key default 1 check (id = 1),
  name           text not null default 'テストサロン',  -- 店名
  business_hours text,  -- 営業時間
  closed_days    text,  -- 定休日
  address        text,  -- 住所
  phone          text,  -- 電話番号
  parking        text,  -- 駐車場
  access         text,  -- アクセス
  reservation    text,  -- 予約方法
  notes          text,  -- その他メモ（支払い方法など自由に）
  updated_at     timestamptz not null default now()
);

-- 最初の1行を作っておく（管理画面では「編集」だけすればよい状態にする）
insert into public.salon_info (id) values (1);


-- ---------------------------------------------------------------------
-- 2. faqs：よくある質問
-- ---------------------------------------------------------------------
create table public.faqs (
  id           uuid primary key default gen_random_uuid(),  -- 自動で付く番号
  category     text not null default 'その他',  -- 予約・料金・駐車場など
  question     text not null,                   -- 質問
  answer       text not null,                   -- 回答
  is_published boolean not null default true,   -- false にするとAIが使わない
  sort_order   integer not null default 0,      -- 管理画面での並び順
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 3. menus：メニュー・料金
-- ---------------------------------------------------------------------
create table public.menus (
  id               uuid primary key default gen_random_uuid(),
  category         text not null default 'その他',  -- カット・カラーなど
  name             text not null,                   -- メニュー名
  price            integer check (price >= 0),      -- 料金（円・数字だけ）
  price_note       text,                            -- 「〜」「ロング+1,100円」など
  duration_minutes integer check (duration_minutes > 0),  -- 所要時間（分）
  description      text,                            -- 説明
  is_published     boolean not null default true,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 4. line_users：友だち追加してくれたお客さん
-- ---------------------------------------------------------------------
create table public.line_users (
  line_user_id    text primary key,   -- LINEが1人ずつに付けるID
  display_name    text,               -- LINEの表示名
  is_following    boolean not null default true,  -- ブロックされたら false
  last_message_at timestamptz,        -- 最後にメッセージが来た日時
  created_at      timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 5. messages：会話履歴
--    role は送信者：'user' = お客さん、'bot' = Bot
-- ---------------------------------------------------------------------
create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  line_user_id text not null references public.line_users (line_user_id) on delete cascade,
  role         text not null check (role in ('user', 'bot')),
  content      text not null,
  created_at   timestamptz not null default now()
);

-- 「この人との会話を時間順に表示」を速くするための索引（本の目次のようなもの）
create index messages_user_time_idx on public.messages (line_user_id, created_at);


-- ---------------------------------------------------------------------
-- 6. unanswered_questions：AIが答えられなかった質問
--    status：'open' = 未対応、'resolved' = 対応済み
-- ---------------------------------------------------------------------
create table public.unanswered_questions (
  id             uuid primary key default gen_random_uuid(),
  line_user_id   text not null references public.line_users (line_user_id) on delete cascade,
  message_id     uuid references public.messages (id) on delete set null,  -- 元のメッセージ
  question       text not null,
  status         text not null default 'open' check (status in ('open', 'resolved')),
  owner_notified boolean not null default false,  -- オーナーにLINE通知したか
  created_at     timestamptz not null default now(),
  resolved_at    timestamptz
);

create index unanswered_status_idx on public.unanswered_questions (status, created_at);
create index unanswered_user_idx on public.unanswered_questions (line_user_id);
create index unanswered_message_idx on public.unanswered_questions (message_id);


-- ---------------------------------------------------------------------
-- 7. broadcasts：一斉配信の記録
--    status：'sent' = 送信成功、'failed' = 失敗
-- ---------------------------------------------------------------------
create table public.broadcasts (
  id            uuid primary key default gen_random_uuid(),
  content       text not null,
  status        text not null check (status in ('sent', 'failed')),
  error_message text,   -- 失敗したときの理由
  sent_at       timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 更新日時を自動で入れる仕組みを、updated_at があるテーブルにつける
-- ---------------------------------------------------------------------
create trigger salon_info_updated_at before update on public.salon_info
  for each row execute function public.set_updated_at();
create trigger faqs_updated_at before update on public.faqs
  for each row execute function public.set_updated_at();
create trigger menus_updated_at before update on public.menus
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- セキュリティ：RLS（行レベルセキュリティ）を全テーブルでオンにする
--   ・ログインしたオーナー（authenticated）だけが読み書きできる
--   ・LINE Bot はサーバー内の管理用の鍵（service_role）で動く。この鍵はRLSの対象外
--   ・公開用の鍵だけを持つ人（anon）は、何も見られない
-- ---------------------------------------------------------------------
alter table public.salon_info           enable row level security;
alter table public.faqs                 enable row level security;
alter table public.menus                enable row level security;
alter table public.line_users           enable row level security;
alter table public.messages             enable row level security;
alter table public.unanswered_questions enable row level security;
alter table public.broadcasts           enable row level security;

create policy "owner_all" on public.salon_info           for all to authenticated using (true) with check (true);
create policy "owner_all" on public.faqs                 for all to authenticated using (true) with check (true);
create policy "owner_all" on public.menus                for all to authenticated using (true) with check (true);
create policy "owner_all" on public.line_users           for all to authenticated using (true) with check (true);
create policy "owner_all" on public.messages             for all to authenticated using (true) with check (true);
create policy "owner_all" on public.unanswered_questions for all to authenticated using (true) with check (true);
create policy "owner_all" on public.broadcasts           for all to authenticated using (true) with check (true);

-- テーブルを使う権限をはっきり渡しておく（anon には渡さない）
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke all on all tables in schema public from anon;
