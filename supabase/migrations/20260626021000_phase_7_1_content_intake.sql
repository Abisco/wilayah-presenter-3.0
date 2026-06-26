create table public.content_import_packages (
  id text primary key check (char_length(id) between 3 and 200),
  title text not null check (char_length(title) between 1 and 200),
  source_kind text not null check (
    source_kind in ('thaqalayn', 'duas_org', 'curated_shia_library', 'community')
  ),
  source_name text not null check (char_length(source_name) between 1 and 200),
  source_url text check (source_url is null or char_length(source_url) <= 2000),
  imported_at timestamptz not null,
  content_kinds text[] not null default array[]::text[],
  review_status text not null default 'draft'
    check (review_status in (
      'draft',
      'validation_failed',
      'ready_for_review',
      'approved',
      'rejected',
      'published',
      'archived'
    )),
  target_moderation_state text not null default 'review_pending'
    check (target_moderation_state in (
      'draft',
      'private',
      'review_pending',
      'approved_public',
      'rejected',
      'archived'
    )),
  reviewer_notes text not null default '' check (char_length(reviewer_notes) <= 4000),
  reviewed_by_user_id uuid references auth.users(id) on delete set null,
  item_count integer not null default 0 check (item_count >= 0),
  validation_issue_count integer not null default 0 check (validation_issue_count >= 0),
  publishable_item_count integer not null default 0 check (publishable_item_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    content_kinds <@ array[
      'hadith',
      'dua',
      'ziyarat',
      'marshiya',
      'noha',
      'matam',
      'qasida'
    ]::text[]
  )
);

create index content_import_packages_status_idx
on public.content_import_packages (review_status, updated_at desc);

alter table public.content_import_packages enable row level security;

create trigger set_content_import_packages_updated_at
before update on public.content_import_packages
for each row execute function public.set_updated_at();

create policy "content import packages are readable by platform admins"
on public.content_import_packages
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "content import packages are insertable by platform admins"
on public.content_import_packages
for insert
to authenticated
with check (public.is_platform_super_admin(auth.uid()));

create policy "content import packages are updatable by platform admins"
on public.content_import_packages
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));

create table public.content_import_items (
  id text primary key check (char_length(id) between 3 and 240),
  package_id text not null references public.content_import_packages(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  content_kind text not null check (
    content_kind in ('hadith', 'dua', 'ziyarat', 'marshiya', 'noha', 'matam', 'qasida')
  ),
  source jsonb not null default '{}'::jsonb,
  language_codes text[] not null default array[]::text[],
  tags jsonb not null default '[]'::jsonb,
  review_status text not null default 'draft'
    check (review_status in (
      'draft',
      'validation_failed',
      'ready_for_review',
      'approved',
      'rejected',
      'published',
      'archived'
    )),
  target_moderation_state text not null default 'review_pending'
    check (target_moderation_state in (
      'draft',
      'private',
      'review_pending',
      'approved_public',
      'rejected',
      'archived'
    )),
  validation_issues jsonb not null default '[]'::jsonb,
  reviewer_notes text not null default '' check (char_length(reviewer_notes) <= 4000),
  corpus_item_id text check (corpus_item_id is null or char_length(corpus_item_id) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index content_import_items_package_idx
on public.content_import_items (package_id, created_at);

alter table public.content_import_items enable row level security;

create trigger set_content_import_items_updated_at
before update on public.content_import_items
for each row execute function public.set_updated_at();

create policy "content import items are readable by platform admins"
on public.content_import_items
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "content import items are insertable by platform admins"
on public.content_import_items
for insert
to authenticated
with check (public.is_platform_super_admin(auth.uid()));

create policy "content import items are updatable by platform admins"
on public.content_import_items
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));

create table public.content_import_validation_issues (
  id text primary key check (char_length(id) between 3 and 260),
  package_id text not null references public.content_import_packages(id) on delete cascade,
  item_id text references public.content_import_items(id) on delete cascade,
  code text not null check (char_length(code) between 1 and 120),
  message text not null check (char_length(message) between 1 and 1000),
  severity text not null check (severity in ('error', 'warning', 'info')),
  field text check (field is null or char_length(field) <= 160),
  created_at timestamptz not null default now()
);

create index content_import_validation_issues_package_idx
on public.content_import_validation_issues (package_id, created_at);

alter table public.content_import_validation_issues enable row level security;

create policy "content import validation issues are readable by platform admins"
on public.content_import_validation_issues
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "content import validation issues are insertable by platform admins"
on public.content_import_validation_issues
for insert
to authenticated
with check (public.is_platform_super_admin(auth.uid()));

create policy "content import validation issues are updatable by platform admins"
on public.content_import_validation_issues
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));

grant select, insert, update on public.content_import_packages to authenticated;
grant select, insert, update on public.content_import_items to authenticated;
grant select, insert, update on public.content_import_validation_issues to authenticated;
