create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are readable by owner"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

create policy "profiles are insertable by owner"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

create policy "profiles are updatable by owner"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table public.corpus_items (
  id text primary key,
  source_kind text not null,
  work_kind text not null,
  work_title text not null,
  passage_kind text not null,
  reference_label text not null,
  sort_key text not null,
  language text,
  moderation_state text not null default 'approved_public'
    check (moderation_state in (
      'draft',
      'private',
      'review_pending',
      'approved_public',
      'rejected',
      'archived'
    )),
  search_text text not null default '',
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index corpus_items_source_kind_idx
on public.corpus_items (source_kind);

create index corpus_items_work_kind_idx
on public.corpus_items (work_kind);

create index corpus_items_sort_idx
on public.corpus_items (work_kind, sort_key);

create index corpus_items_search_text_idx
on public.corpus_items using gin (to_tsvector('simple', search_text));

alter table public.corpus_items enable row level security;

create policy "approved corpus items are public readable"
on public.corpus_items
for select
to anon, authenticated
using (moderation_state = 'approved_public');

create trigger set_corpus_items_updated_at
before update on public.corpus_items
for each row execute function public.set_updated_at();

create table public.saved_announcements (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('announcement', 'custom_text', 'lecture_note')),
  title text not null check (char_length(title) between 1 and 160),
  primary_text text not null check (char_length(primary_text) between 1 and 8000),
  primary_language text not null default 'en',
  translation_text text not null default '',
  translation_language text not null default 'en',
  transliteration_text text not null default '',
  transliteration_language text not null default 'en',
  preferred_output_look text not null default 'alert-banner'
    check (preferred_output_look in (
      'full',
      'presenter-left',
      'lower-third',
      'lower-third-left',
      'transparent-key',
      'alert-banner'
    )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saved_announcements_user_updated_idx
on public.saved_announcements (user_id, updated_at desc);

alter table public.saved_announcements enable row level security;

create policy "saved announcements are readable by owner"
on public.saved_announcements
for select
to authenticated
using (auth.uid() = user_id);

create policy "saved announcements are insertable by owner"
on public.saved_announcements
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "saved announcements are updatable by owner"
on public.saved_announcements
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "saved announcements are deletable by owner"
on public.saved_announcements
for delete
to authenticated
using (auth.uid() = user_id);

create trigger set_saved_announcements_updated_at
before update on public.saved_announcements
for each row execute function public.set_updated_at();

create table public.saved_recitation_sets (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('noha', 'matam', 'marshiya', 'qasida')),
  title text not null check (char_length(title) between 1 and 160),
  raw_text text not null check (char_length(raw_text) between 1 and 50000),
  parsed_deck_json jsonb not null,
  language text not null default 'auto',
  transliteration_language text not null default 'en',
  translation_language text not null default 'en',
  preferred_output_look text not null default 'full'
    check (preferred_output_look in (
      'full',
      'presenter-left',
      'lower-third',
      'lower-third-left',
      'transparent-key',
      'alert-banner'
    )),
  theme_id text not null default 'theme:karbala-dark',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index saved_recitation_sets_user_updated_idx
on public.saved_recitation_sets (user_id, updated_at desc);

create index saved_recitation_sets_tags_idx
on public.saved_recitation_sets using gin (tags);

alter table public.saved_recitation_sets enable row level security;

create policy "saved recitation sets are readable by owner"
on public.saved_recitation_sets
for select
to authenticated
using (auth.uid() = user_id);

create policy "saved recitation sets are insertable by owner"
on public.saved_recitation_sets
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "saved recitation sets are updatable by owner"
on public.saved_recitation_sets
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "saved recitation sets are deletable by owner"
on public.saved_recitation_sets
for delete
to authenticated
using (auth.uid() = user_id);

create trigger set_saved_recitation_sets_updated_at
before update on public.saved_recitation_sets
for each row execute function public.set_updated_at();

grant select on public.corpus_items to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.saved_announcements to authenticated;
grant select, insert, update, delete on public.saved_recitation_sets to authenticated;
