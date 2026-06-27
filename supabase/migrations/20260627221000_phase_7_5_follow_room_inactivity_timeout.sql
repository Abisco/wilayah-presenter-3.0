drop function if exists public.publish_follow_room_snapshot(
  uuid,
  bigint,
  text,
  text,
  jsonb,
  jsonb,
  timestamptz,
  timestamptz,
  text,
  uuid,
  uuid
);

drop function if exists public.publish_follow_room_snapshot(
  uuid,
  bigint,
  text,
  text,
  jsonb,
  jsonb,
  timestamptz,
  timestamptz,
  timestamptz,
  text,
  uuid,
  uuid
);

create function public.publish_follow_room_snapshot(
  p_room_id uuid,
  p_revision bigint,
  p_current_content_id text,
  p_presenter_mode text,
  p_current_item_payload jsonb,
  p_strip_items_payload jsonb,
  p_generated_at timestamptz,
  p_updated_at timestamptz,
  p_expires_at timestamptz default null,
  p_current_playlist_entry_id text default null,
  p_current_program_section_id uuid default null,
  p_current_program_entry_id uuid default null
)
returns table (
  room_id uuid,
  workspace_id uuid,
  program_id uuid,
  created_by_user_id uuid,
  status text,
  room_audience_navigation_mode text,
  expires_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  revision bigint,
  current_content_id text,
  presenter_mode text,
  current_playlist_entry_id text,
  current_program_section_id uuid,
  current_program_entry_id uuid,
  updated_by_user_id uuid,
  state_updated_at timestamptz,
  snapshot_audience_navigation_mode text,
  current_item_payload jsonb,
  strip_items_payload jsonb,
  generated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_revision bigint;
  v_room public.follow_rooms%rowtype;
  v_snapshot_revision bigint;
  v_state_revision bigint;
  v_strip_items_payload jsonb;
  v_updated_by_user_id uuid;
begin
  v_updated_by_user_id := auth.uid();

  if v_updated_by_user_id is null then
    raise exception 'Follow room publishing requires an authenticated user.'
      using errcode = '42501';
  end if;

  select *
  into v_room
  from public.follow_rooms room
  where room.id = p_room_id
  for update;

  if not found then
    raise exception 'Follow room does not exist.'
      using errcode = 'P0002';
  end if;

  if not public.can_manage_active_follow_room(p_room_id, v_updated_by_user_id) then
    raise exception 'Follow room is not active or writable.'
      using errcode = '42501';
  end if;

  if p_revision <= 0 then
    raise exception 'Follow room snapshot revision must be positive.'
      using errcode = '23514';
  end if;

  if p_current_item_payload->>'contentId' is distinct from p_current_content_id then
    raise exception 'Follow room current item must match the room state.'
      using errcode = '23514';
  end if;

  if p_expires_at is not null and p_expires_at <= p_updated_at then
    raise exception 'Follow room expiry must be after the publish time.'
      using errcode = '23514';
  end if;

  select state.revision
  into v_state_revision
  from public.follow_room_state state
  where state.room_id = p_room_id
  for update;

  select snapshot.revision
  into v_snapshot_revision
  from public.follow_room_snapshots snapshot
  where snapshot.room_id = p_room_id
  for update;

  v_current_revision := greatest(
    coalesce(v_state_revision, 0),
    coalesce(v_snapshot_revision, 0)
  );

  if v_current_revision >= p_revision then
    raise exception 'Follow room snapshot revision is stale.'
      using errcode = '23514';
  end if;

  if p_expires_at is not null and p_expires_at > v_room.expires_at then
    update public.follow_rooms room
    set
      expires_at = greatest(room.expires_at, p_expires_at),
      updated_at = p_updated_at
    where room.id = p_room_id
    returning *
    into v_room;
  end if;

  v_strip_items_payload := case
    when v_room.audience_navigation_mode = 'live_only'
      then '[]'::jsonb
    else coalesce(p_strip_items_payload, '[]'::jsonb)
  end;

  insert into public.follow_room_state (
    room_id,
    revision,
    current_content_id,
    presenter_mode,
    current_playlist_entry_id,
    current_program_section_id,
    current_program_entry_id,
    updated_by_user_id,
    updated_at
  )
  values (
    p_room_id,
    p_revision,
    p_current_content_id,
    p_presenter_mode,
    p_current_playlist_entry_id,
    p_current_program_section_id,
    p_current_program_entry_id,
    v_updated_by_user_id,
    p_updated_at
  )
  on conflict (room_id) do update
  set
    revision = excluded.revision,
    current_content_id = excluded.current_content_id,
    presenter_mode = excluded.presenter_mode,
    current_playlist_entry_id = excluded.current_playlist_entry_id,
    current_program_section_id = excluded.current_program_section_id,
    current_program_entry_id = excluded.current_program_entry_id,
    updated_by_user_id = excluded.updated_by_user_id,
    updated_at = excluded.updated_at;

  insert into public.follow_room_snapshots (
    room_id,
    revision,
    audience_navigation_mode,
    current_item_payload,
    strip_items_payload,
    generated_at
  )
  values (
    p_room_id,
    p_revision,
    v_room.audience_navigation_mode,
    p_current_item_payload,
    v_strip_items_payload,
    p_generated_at
  )
  on conflict (room_id) do update
  set
    revision = excluded.revision,
    audience_navigation_mode = excluded.audience_navigation_mode,
    current_item_payload = excluded.current_item_payload,
    strip_items_payload = excluded.strip_items_payload,
    generated_at = excluded.generated_at;

  insert into public.follow_room_events (
    room_id,
    actor_user_id,
    kind,
    revision
  )
  values (
    p_room_id,
    v_updated_by_user_id,
    'snapshot_published',
    p_revision
  );

  return query
  select
    v_room.id,
    v_room.workspace_id,
    v_room.program_id,
    v_room.created_by_user_id,
    v_room.status,
    v_room.audience_navigation_mode,
    v_room.expires_at,
    v_room.ended_at,
    v_room.created_at,
    v_room.updated_at,
    p_revision,
    p_current_content_id,
    p_presenter_mode,
    p_current_playlist_entry_id,
    p_current_program_section_id,
    p_current_program_entry_id,
    v_updated_by_user_id,
    p_updated_at,
    v_room.audience_navigation_mode,
    p_current_item_payload,
    v_strip_items_payload,
    p_generated_at;
end;
$$;

grant execute on function public.publish_follow_room_snapshot(
  uuid,
  bigint,
  text,
  text,
  jsonb,
  jsonb,
  timestamptz,
  timestamptz,
  timestamptz,
  text,
  uuid,
  uuid
) to authenticated;
