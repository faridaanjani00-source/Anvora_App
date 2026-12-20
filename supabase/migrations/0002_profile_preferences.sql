-- =============================================================================
-- 0002_profile_preferences.sql — Ekstensi profil, avatar, dan preferensi ANVORA
-- Aman dijalankan berulang (idempotent) dan memakai tabel public.profiles yang ada.
-- =============================================================================

set search_path = public, extensions;

alter table public.profiles
  add column if not exists email text,
  add column if not exists phone_number text,
  add column if not exists birth_date date,
  add column if not exists gender text check (gender is null or gender in ('male', 'female', 'other')),
  add column if not exists avatar_type text not null default 'character' check (avatar_type in ('character', 'upload', 'initial')),
  add column if not exists avatar_id text not null default 'luffy',
  add column if not exists avatar_url text,
  add column if not exists theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  add column if not exists accent_color text not null default 'dusty-rose',
  add column if not exists language text not null default 'id' check (language in ('id', 'en')),
  add column if not exists notification_enabled boolean not null default true,
  add column if not exists bill_reminder_enabled boolean not null default true,
  add column if not exists budget_reminder_enabled boolean not null default true,
  add column if not exists recurring_transaction_enabled boolean not null default true;

-- Pastikan RLS aktif dan tiap pengguna hanya dapat mengakses baris miliknya sendiri.
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Bucket Storage untuk foto profil unggahan pengguna (maks 5 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_read_public" on storage.objects;
create policy "avatars_read_public"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_upload_own" on storage.objects;
create policy "avatars_upload_own"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
  on storage.objects for update
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own"
  on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
