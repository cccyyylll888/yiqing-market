create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  handle text not null unique,
  bio text not null default '刚来到忆青集，正在整理自己的旧物故事。',
  avatar_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  category text not null,
  image_url text not null,
  condition text,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null unique references public.items(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  story text not null,
  copy text not null,
  cover_image_url text not null default '',
  cover_prompt text not null default '',
  status text not null default 'PUBLISHED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notes add column if not exists cover_image_url text not null default '';
alter table public.notes add column if not exists cover_prompt text not null default '';

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (note_id, user_id)
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (note_id, user_id)
);

create table if not exists public.recommendation_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  title text not null,
  price text not null,
  image_url text not null,
  source_url text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists items_category_idx on public.items(category);
create index if not exists items_owner_id_idx on public.items(owner_id);
create index if not exists notes_author_id_idx on public.notes(author_id);
create index if not exists notes_created_at_idx on public.notes(created_at);
create index if not exists comments_note_id_idx on public.comments(note_id);
create index if not exists comments_author_id_idx on public.comments(author_id);
create index if not exists comments_parent_id_idx on public.comments(parent_id);
create index if not exists likes_user_id_idx on public.likes(user_id);
create index if not exists favorites_user_id_idx on public.favorites(user_id);
create index if not exists recommendation_items_category_idx on public.recommendation_items(category);

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.notes enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.favorites enable row level security;
alter table public.recommendation_items enable row level security;

drop policy if exists "profiles readable" on public.profiles;
drop policy if exists "items readable" on public.items;
drop policy if exists "notes readable" on public.notes;
drop policy if exists "comments readable" on public.comments;
drop policy if exists "likes readable" on public.likes;
drop policy if exists "favorites readable" on public.favorites;
drop policy if exists "recommendations readable" on public.recommendation_items;

create policy "profiles readable" on public.profiles for select using (true);
create policy "items readable" on public.items for select using (true);
create policy "notes readable" on public.notes for select using (true);
create policy "comments readable" on public.comments for select using (true);
create policy "likes readable" on public.likes for select using (true);
create policy "favorites readable" on public.favorites for select using (true);
create policy "recommendations readable" on public.recommendation_items for select using (true);

insert into public.recommendation_items (category, title, price, image_url, source_url, reason)
values
  ('胶片相机', '复古相机肩带', '¥79', 'https://images.unsplash.com/photo-1516724562728-afc824a36e84?q=80&w=800&auto=format&fit=crop', 'https://example.com/camera-strap', '适合继续使用老相机的人。'),
  ('胶片相机', '135 彩色胶卷三卷装', '¥128', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=800&auto=format&fit=crop', 'https://example.com/film-rolls', '让旧相机重新有新照片。'),
  ('腕表', '深棕皮质表带', '¥96', 'https://images.unsplash.com/photo-1434056886845-dac89ffe9b56?q=80&w=800&auto=format&fit=crop', 'https://example.com/watch-strap', '给旧表换一个更日常的触感。'),
  ('茶器', '手作棉麻杯垫', '¥38', 'https://images.unsplash.com/photo-1517705008128-361805f42e86?q=80&w=800&auto=format&fit=crop', 'https://example.com/coaster', '和青瓷茶杯搭配出安静的桌面。'),
  ('旧书', '无酸纸书衣', '¥45', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=800&auto=format&fit=crop', 'https://example.com/book-cover', '保护泛黄纸页，也保留翻阅手感。')
on conflict do nothing;
