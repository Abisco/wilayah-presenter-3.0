create or replace function public.accept_workspace_invitation(
  p_token text
)
returns public.workspace_memberships
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_email text;
  v_actor_id uuid := auth.uid();
  v_invitation public.workspace_invitations%rowtype;
  v_membership public.workspace_memberships%rowtype;
  v_token_hash text;
begin
  if v_actor_id is null then
    raise exception 'Sign in before accepting a workspace invitation.'
      using errcode = '42501';
  end if;

  if p_token is null or char_length(trim(p_token)) < 16 then
    raise exception 'Workspace invitation token is invalid.'
      using errcode = '22023';
  end if;

  v_token_hash := encode(extensions.digest(trim(p_token), 'sha256'), 'hex');

  select lower(coalesce(email, ''))
  into v_actor_email
  from auth.users
  where id = v_actor_id;

  select *
  into v_invitation
  from public.workspace_invitations
  where token_hash = v_token_hash
  for update;

  if not found then
    raise exception 'Workspace invitation was not found.'
      using errcode = 'P0002';
  end if;

  if lower(v_invitation.email) <> v_actor_email then
    raise exception 'Sign in with the invited email address.'
      using errcode = '42501';
  end if;

  if v_invitation.status = 'accepted' then
    select *
    into v_membership
    from public.workspace_memberships
    where workspace_id = v_invitation.workspace_id
      and user_id = v_actor_id;

    if found then
      return v_membership;
    end if;
  end if;

  if v_invitation.status <> 'pending' then
    raise exception 'Workspace invitation has already been used.'
      using errcode = '23514';
  end if;

  if v_invitation.expires_at <= now() then
    update public.workspace_invitations
    set status = 'expired'
    where id = v_invitation.id;

    raise exception 'Workspace invitation has expired.'
      using errcode = '23514';
  end if;

  insert into public.workspace_memberships (
    workspace_id,
    user_id,
    role,
    status,
    invited_by_user_id
  )
  values (
    v_invitation.workspace_id,
    v_actor_id,
    v_invitation.role,
    'active',
    v_invitation.invited_by_user_id
  )
  on conflict (workspace_id, user_id) do update
    set role = case
      when workspace_memberships.role = 'workspace_admin' then workspace_memberships.role
      when workspace_memberships.role = 'workspace_editor'
        and excluded.role = 'workspace_viewer' then workspace_memberships.role
      else excluded.role
    end,
    status = 'active',
    invited_by_user_id = excluded.invited_by_user_id,
    updated_at = now()
  returning * into v_membership;

  update public.workspace_invitations
  set status = 'accepted'
  where id = v_invitation.id;

  insert into public.audit_events (
    actor_user_id,
    workspace_id,
    kind,
    target_type,
    target_id,
    reason,
    after_data
  )
  values (
    v_actor_id,
    v_invitation.workspace_id,
    'workspace_membership_updated',
    'workspace_membership',
    v_invitation.workspace_id::text || ':' || v_actor_id::text,
    'Workspace invitation accepted.',
    jsonb_build_object(
      'invitationId', v_invitation.id,
      'role', v_membership.role,
      'status', v_membership.status,
      'userId', v_actor_id
    )
  );

  return v_membership;
end;
$$;

grant execute on function public.accept_workspace_invitation(text) to authenticated;
