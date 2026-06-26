create table public.background_assets (
  id text primary key check (char_length(id) between 3 and 200),
  title text not null check (char_length(title) between 1 and 160),
  kind text not null check (kind in ('image', 'pattern', 'artwork', 'texture')),
  storage_kind text not null check (
    storage_kind in ('local-example', 'hosted-static-asset', 'admin-upload')
  ),
  src text not null check (char_length(src) between 1 and 2000),
  tags jsonb not null default '[]'::jsonb,
  source jsonb not null default '{}'::jsonb,
  recommended_overlay text not null check (
    recommended_overlay in ('dark', 'light', 'gradient', 'solid-panel')
  ),
  allowed_output_looks text[] not null default array[]::text[],
  moderation_state text not null default 'review_pending'
    check (moderation_state in (
      'draft',
      'private',
      'review_pending',
      'approved_public',
      'rejected',
      'archived'
    )),
  readability jsonb not null default '{}'::jsonb,
  created_by_user_id uuid references auth.users(id) on delete set null,
  reviewed_by_user_id uuid references auth.users(id) on delete set null,
  review_note text not null default '' check (char_length(review_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    array_length(allowed_output_looks, 1) is null
    or allowed_output_looks <@ array[
      'full',
      'presenter-left',
      'lower-third',
      'lower-third-left',
      'transparent-key',
      'alert-banner'
    ]::text[]
  )
);

create index background_assets_moderation_idx
on public.background_assets (moderation_state, updated_at desc);

create index background_assets_tags_idx
on public.background_assets using gin (tags);

alter table public.background_assets enable row level security;

create trigger set_background_assets_updated_at
before update on public.background_assets
for each row execute function public.set_updated_at();

create policy "approved background assets are publicly readable"
on public.background_assets
for select
to anon, authenticated
using (moderation_state = 'approved_public');

create policy "background assets are readable by platform admins"
on public.background_assets
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "background assets are insertable by platform admins"
on public.background_assets
for insert
to authenticated
with check (public.is_platform_super_admin(auth.uid()));

create policy "background assets are updatable by platform admins"
on public.background_assets
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));

create table public.background_asset_rules (
  id text primary key check (char_length(id) between 3 and 200),
  asset_id text not null references public.background_assets(id) on delete cascade,
  target jsonb not null,
  priority integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (target ? 'type')
);

create index background_asset_rules_asset_idx
on public.background_asset_rules (asset_id);

create index background_asset_rules_target_idx
on public.background_asset_rules using gin (target);

alter table public.background_asset_rules enable row level security;

create trigger set_background_asset_rules_updated_at
before update on public.background_asset_rules
for each row execute function public.set_updated_at();

create policy "approved background asset rules are publicly readable"
on public.background_asset_rules
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.background_assets asset
    where asset.id = background_asset_rules.asset_id
      and asset.moderation_state = 'approved_public'
  )
);

create policy "background asset rules are readable by platform admins"
on public.background_asset_rules
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "background asset rules are insertable by platform admins"
on public.background_asset_rules
for insert
to authenticated
with check (public.is_platform_super_admin(auth.uid()));

create policy "background asset rules are updatable by platform admins"
on public.background_asset_rules
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));
