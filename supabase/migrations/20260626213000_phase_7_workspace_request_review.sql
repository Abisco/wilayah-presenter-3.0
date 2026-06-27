create or replace function public.approve_workspace_access_request(
  p_request_id uuid,
  p_workspace_slug text,
  p_location_label text default '',
  p_review_note text default ''
)
returns public.workspace_access_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_request public.workspace_access_requests%rowtype;
  v_workspace_id uuid := extensions.gen_random_uuid();
  v_review_note text := coalesce(p_review_note, '');
begin
  if not public.is_platform_super_admin(v_actor_id) then
    raise exception 'Platform admin access is required.'
      using errcode = '42501';
  end if;

  select *
  into v_request
  from public.workspace_access_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Workspace request was not found.'
      using errcode = 'P0002';
  end if;

  if v_request.status <> 'new' then
    raise exception 'Workspace request has already been reviewed.'
      using errcode = '23514';
  end if;

  insert into public.workspaces (
    id,
    name,
    slug,
    location_label,
    approval_status,
    requested_by_user_id,
    approved_by_user_id,
    approval_note
  )
  values (
    v_workspace_id,
    v_request.requested_workspace_name,
    p_workspace_slug,
    coalesce(p_location_label, ''),
    'approved',
    v_request.requester_user_id,
    v_actor_id,
    v_review_note
  );

  insert into public.workspace_memberships (
    workspace_id,
    user_id,
    role,
    status,
    invited_by_user_id
  )
  values (
    v_workspace_id,
    v_request.requester_user_id,
    'workspace_admin',
    'active',
    v_actor_id
  );

  update public.workspace_access_requests
  set
    status = 'approved',
    reviewed_by_user_id = v_actor_id,
    review_note = v_review_note,
    workspace_id = v_workspace_id
  where id = p_request_id
  returning * into v_request;

  insert into public.audit_events (
    actor_user_id,
    workspace_id,
    kind,
    target_type,
    target_id,
    reason,
    after_data
  )
  values
    (
      v_actor_id,
      v_workspace_id,
      'workspace_approved',
      'workspace',
      v_workspace_id::text,
      v_review_note,
      jsonb_build_object(
        'requestId', p_request_id,
        'requesterUserId', v_request.requester_user_id,
        'workspaceSlug', p_workspace_slug
      )
    ),
    (
      v_actor_id,
      v_workspace_id,
      'workspace_membership_updated',
      'workspace_membership',
      v_workspace_id::text || ':' || v_request.requester_user_id::text,
      'Requester became the first workspace admin.',
      jsonb_build_object(
        'role', 'workspace_admin',
        'status', 'active',
        'userId', v_request.requester_user_id
      )
    );

  return v_request;
end;
$$;

create or replace function public.reject_workspace_access_request(
  p_request_id uuid,
  p_review_note text default ''
)
returns public.workspace_access_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id uuid := auth.uid();
  v_request public.workspace_access_requests%rowtype;
  v_review_note text := coalesce(p_review_note, '');
begin
  if not public.is_platform_super_admin(v_actor_id) then
    raise exception 'Platform admin access is required.'
      using errcode = '42501';
  end if;

  select *
  into v_request
  from public.workspace_access_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Workspace request was not found.'
      using errcode = 'P0002';
  end if;

  if v_request.status <> 'new' then
    raise exception 'Workspace request has already been reviewed.'
      using errcode = '23514';
  end if;

  update public.workspace_access_requests
  set
    status = 'rejected',
    reviewed_by_user_id = v_actor_id,
    review_note = v_review_note
  where id = p_request_id
  returning * into v_request;

  insert into public.audit_events (
    actor_user_id,
    kind,
    target_type,
    target_id,
    reason,
    after_data
  )
  values (
    v_actor_id,
    'workspace_rejected',
    'admin_record',
    p_request_id::text,
    v_review_note,
    jsonb_build_object(
      'requestId', p_request_id,
      'requesterUserId', v_request.requester_user_id
    )
  );

  return v_request;
end;
$$;

grant execute on function public.approve_workspace_access_request(
  uuid,
  text,
  text,
  text
) to authenticated;

grant execute on function public.reject_workspace_access_request(
  uuid,
  text
) to authenticated;
