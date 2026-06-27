create table public.follow_rooms (
  id uuid primary key default extensions.gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  program_id uuid references public.programs(id) on delete set null,
  created_by_user_id uuid not null references auth.users(id) on delete restrict,
  room_code_hash text not null unique
    check (char_length(room_code_hash) between 16 and 256)
    check (room_code_hash ~ '^[a-f0-9]+$')
    check (room_code_hash = lower(btrim(room_code_hash))),
  status text not null default 'active'
    check (status in ('active', 'ended', 'expired')),
  audience_navigation_mode text not null default 'live_only'
    check (audience_navigation_mode in ('live_only', 'browse_allowed')),
  expires_at timestamptz not null,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (program_id is null or workspace_id is not null),
  check (expires_at > created_at),
  check (ended_at is null or ended_at >= created_at)
);

create index follow_rooms_workspace_idx
on public.follow_rooms (workspace_id, status, updated_at desc)
where workspace_id is not null;

create index follow_rooms_creator_idx
on public.follow_rooms (created_by_user_id, status, updated_at desc);

create index follow_rooms_status_expiry_idx
on public.follow_rooms (status, expires_at);

alter table public.follow_rooms enable row level security;

create trigger set_follow_rooms_updated_at
before update on public.follow_rooms
for each row execute function public.set_updated_at();

create or replace function public.enforce_follow_room_program_workspace()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_program_workspace_id uuid;
begin
  if new.program_id is null then
    return new;
  end if;

  if new.workspace_id is null then
    raise exception 'Follow room program requires a workspace.'
      using errcode = '23514';
  end if;

  select program.workspace_id
  into v_program_workspace_id
  from public.programs program
  where program.id = new.program_id;

  if not found then
    raise exception 'Follow room program does not exist.'
      using errcode = '23503';
  end if;

  if v_program_workspace_id is distinct from new.workspace_id then
    raise exception 'Follow room program must belong to the room workspace.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger enforce_follow_room_program_workspace
before insert or update of workspace_id, program_id on public.follow_rooms
for each row execute function public.enforce_follow_room_program_workspace();

create or replace function public.can_manage_follow_room(
  check_room_id uuid,
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select check_user_id is not null
    and (
      public.is_platform_super_admin(check_user_id)
      or exists (
        select 1
        from public.follow_rooms room
        where room.id = check_room_id
          and (
            room.created_by_user_id = check_user_id
            or (
              room.workspace_id is not null
              and public.has_workspace_role(
                room.workspace_id,
                array['workspace_admin', 'workspace_editor'],
                check_user_id
              )
            )
          )
      )
    );
$$;

create or replace function public.can_read_follow_room_operator_state(
  check_room_id uuid,
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select check_user_id is not null
    and (
      public.is_platform_super_admin(check_user_id)
      or exists (
        select 1
        from public.follow_rooms room
        where room.id = check_room_id
          and (
            room.created_by_user_id = check_user_id
            or (
              room.workspace_id is not null
              and public.has_workspace_role(room.workspace_id)
            )
          )
      )
    );
$$;

create or replace function public.can_manage_active_follow_room(
  check_room_id uuid,
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.can_manage_follow_room(check_room_id, check_user_id)
    and exists (
      select 1
      from public.follow_rooms room
      where room.id = check_room_id
        and room.status = 'active'
        and room.expires_at > now()
    );
$$;

create policy "follow rooms are readable by operators and workspace members"
on public.follow_rooms
for select
to authenticated
using (public.can_read_follow_room_operator_state(id, auth.uid()));

create policy "follow rooms are insertable by workspace editors or owners"
on public.follow_rooms
for insert
to authenticated
with check (
  created_by_user_id = auth.uid()
  and (
    workspace_id is null
    or public.has_workspace_role(
      workspace_id,
      array['workspace_admin', 'workspace_editor'],
      auth.uid()
    )
  )
  and (
    program_id is null
    or (
      workspace_id is not null
      and exists (
        select 1
        from public.programs program
        where program.id = follow_rooms.program_id
          and program.workspace_id = follow_rooms.workspace_id
      )
      and public.can_access_program(
        program_id,
        array['workspace_admin', 'workspace_editor'],
        auth.uid()
      )
    )
  )
);

create policy "follow rooms are updatable by room operators"
on public.follow_rooms
for update
to authenticated
using (public.can_manage_active_follow_room(id, auth.uid()))
with check (
  public.can_manage_follow_room(id, auth.uid())
  and (
    (
      status = 'active'
      and expires_at > now()
      and ended_at is null
    )
    or (
      status = 'ended'
      and ended_at is not null
    )
  )
);

create table public.follow_room_state (
  room_id uuid primary key references public.follow_rooms(id) on delete cascade,
  revision bigint not null check (revision > 0),
  current_content_id text not null check (char_length(current_content_id) between 1 and 240),
  presenter_mode text not null check (presenter_mode in (
    'source_browse',
    'playlist',
    'program'
  )),
  current_playlist_entry_id text,
  current_program_section_id uuid references public.program_sections(id) on delete set null,
  current_program_entry_id uuid references public.program_section_entries(id) on delete set null,
  updated_by_user_id uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now()
);

alter table public.follow_room_state enable row level security;

create policy "follow room state is readable by operators"
on public.follow_room_state
for select
to authenticated
using (public.can_read_follow_room_operator_state(room_id, auth.uid()));

create policy "follow room state is insertable by room operators"
on public.follow_room_state
for insert
to authenticated
with check (
  updated_by_user_id = auth.uid()
  and public.can_manage_active_follow_room(room_id, auth.uid())
);

create policy "follow room state is updatable by room operators"
on public.follow_room_state
for update
to authenticated
using (public.can_manage_active_follow_room(room_id, auth.uid()))
with check (
  updated_by_user_id = auth.uid()
  and public.can_manage_active_follow_room(room_id, auth.uid())
);

-- Current-snapshot model: one audience-visible render payload per room.
-- Historical room changes belong in follow_room_events.
create table public.follow_room_snapshots (
  room_id uuid primary key references public.follow_rooms(id) on delete cascade,
  revision bigint not null check (revision > 0),
  audience_navigation_mode text not null check (
    audience_navigation_mode in ('live_only', 'browse_allowed')
  ),
  current_item_payload jsonb not null check (jsonb_typeof(current_item_payload) = 'object'),
  strip_items_payload jsonb not null default '[]'::jsonb
    check (jsonb_typeof(strip_items_payload) = 'array'),
  generated_at timestamptz not null default now(),
  check (
    audience_navigation_mode <> 'live_only'
    or jsonb_array_length(strip_items_payload) = 0
  )
);

alter table public.follow_room_snapshots enable row level security;

create policy "follow room snapshots are readable by operators"
on public.follow_room_snapshots
for select
to authenticated
using (public.can_read_follow_room_operator_state(room_id, auth.uid()));

create policy "follow room snapshots are insertable by room operators"
on public.follow_room_snapshots
for insert
to authenticated
with check (public.can_manage_active_follow_room(room_id, auth.uid()));

create policy "follow room snapshots are updatable by room operators"
on public.follow_room_snapshots
for update
to authenticated
using (public.can_manage_active_follow_room(room_id, auth.uid()))
with check (public.can_manage_active_follow_room(room_id, auth.uid()));

create table public.follow_room_events (
  id uuid primary key default extensions.gen_random_uuid(),
  room_id uuid not null references public.follow_rooms(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  kind text not null check (kind in (
    'room_started',
    'room_ended',
    'snapshot_published'
  )),
  revision bigint,
  note text not null default '' check (char_length(note) <= 2000),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index follow_room_events_room_idx
on public.follow_room_events (room_id, created_at desc);

alter table public.follow_room_events enable row level security;

create policy "follow room events are readable by operators"
on public.follow_room_events
for select
to authenticated
using (public.can_read_follow_room_operator_state(room_id, auth.uid()));

create policy "follow room events are insertable by room operators"
on public.follow_room_events
for insert
to authenticated
with check (
  actor_user_id = auth.uid()
  and public.can_manage_active_follow_room(room_id, auth.uid())
);

create or replace function public.read_follow_room_snapshot_by_code(
  p_room_code_hash text,
  p_now timestamptz default now()
)
returns table (
  status text,
  room_id uuid,
  revision bigint,
  audience_navigation_mode text,
  current_item_payload jsonb,
  strip_items_payload jsonb,
  generated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_normalized_hash text;
  v_room public.follow_rooms%rowtype;
  v_snapshot public.follow_room_snapshots%rowtype;
begin
  v_normalized_hash := lower(btrim(coalesce(p_room_code_hash, '')));

  if v_normalized_hash = ''
     or char_length(v_normalized_hash) < 16
     or char_length(v_normalized_hash) > 256
     or v_normalized_hash !~ '^[a-f0-9]+$' then
    return query select 'invalid_code'::text, null::uuid, null::bigint, null::text, null::jsonb, null::jsonb, null::timestamptz;
    return;
  end if;

  select *
  into v_room
  from public.follow_rooms
  where room_code_hash = v_normalized_hash;

  if not found then
    return query select 'not_found'::text, null::uuid, null::bigint, null::text, null::jsonb, null::jsonb, null::timestamptz;
    return;
  end if;

  if v_room.status = 'ended' then
    return query select 'ended'::text, null::uuid, null::bigint, null::text, null::jsonb, null::jsonb, null::timestamptz;
    return;
  end if;

  if v_room.status = 'expired' or v_room.expires_at <= p_now then
    return query select 'expired'::text, null::uuid, null::bigint, null::text, null::jsonb, null::jsonb, null::timestamptz;
    return;
  end if;

  select *
  into v_snapshot
  from public.follow_room_snapshots
  where follow_room_snapshots.room_id = v_room.id;

  if not found then
    return query select 'no_snapshot'::text, null::uuid, null::bigint, null::text, null::jsonb, null::jsonb, null::timestamptz;
    return;
  end if;

  return query
  select
    'found'::text,
    v_room.id,
    v_snapshot.revision,
    v_snapshot.audience_navigation_mode,
    v_snapshot.current_item_payload,
    case
      when v_snapshot.audience_navigation_mode = 'live_only'
        then '[]'::jsonb
      else v_snapshot.strip_items_payload
    end,
    v_snapshot.generated_at;
end;
$$;

grant select, insert, update on public.follow_rooms to authenticated;
grant select, insert, update on public.follow_room_state to authenticated;
grant select, insert, update on public.follow_room_snapshots to authenticated;
grant select, insert on public.follow_room_events to authenticated;
grant execute on function public.read_follow_room_snapshot_by_code(text, timestamptz) to anon, authenticated;
