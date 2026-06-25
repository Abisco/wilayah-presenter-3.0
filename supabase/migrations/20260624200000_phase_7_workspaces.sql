create table public.platform_admin_grants (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_by_user_id uuid references auth.users(id) on delete set null,
  reason text not null default '' check (char_length(reason) <= 1000),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.platform_admin_grants enable row level security;

create or replace function public.is_platform_super_admin(
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select check_user_id is not null
    and exists (
      select 1
      from public.platform_admin_grants grant_row
      where grant_row.user_id = check_user_id
        and grant_row.revoked_at is null
    );
$$;

create policy "platform admin grants are readable by owner or platform admin"
on public.platform_admin_grants
for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_platform_super_admin(auth.uid())
);

create table public.workspaces (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  slug text not null unique check (
    char_length(slug) between 3 and 80
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  location_label text not null default '' check (char_length(location_label) <= 200),
  approval_status text not null default 'requested'
    check (approval_status in (
      'requested',
      'approved',
      'rejected',
      'suspended',
      'archived'
    )),
  requested_by_user_id uuid references auth.users(id) on delete set null,
  approved_by_user_id uuid references auth.users(id) on delete set null,
  approval_note text not null default '' check (char_length(approval_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workspaces_approval_status_idx
on public.workspaces (approval_status, created_at desc);

create index workspaces_requested_by_idx
on public.workspaces (requested_by_user_id, created_at desc)
where requested_by_user_id is not null;

alter table public.workspaces enable row level security;

create trigger set_workspaces_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

create table public.workspace_memberships (
  id uuid primary key default extensions.gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in (
    'workspace_admin',
    'workspace_editor',
    'workspace_viewer'
  )),
  status text not null default 'invited'
    check (status in ('invited', 'active', 'suspended', 'removed')),
  invited_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index workspace_memberships_user_idx
on public.workspace_memberships (user_id, status, workspace_id);

create index workspace_memberships_workspace_idx
on public.workspace_memberships (workspace_id, status, role);

alter table public.workspace_memberships enable row level security;

create trigger set_workspace_memberships_updated_at
before update on public.workspace_memberships
for each row execute function public.set_updated_at();

create or replace function public.has_workspace_role(
  check_workspace_id uuid,
  allowed_roles text[] default array[
    'workspace_admin',
    'workspace_editor',
    'workspace_viewer'
  ],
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
        from public.workspace_memberships membership
        join public.workspaces workspace
          on workspace.id = membership.workspace_id
        where membership.workspace_id = check_workspace_id
          and membership.user_id = check_user_id
          and membership.status = 'active'
          and membership.role = any(allowed_roles)
          and workspace.approval_status = 'approved'
      )
    );
$$;

create policy "workspaces are readable by requester member or platform admin"
on public.workspaces
for select
to authenticated
using (
  requested_by_user_id = auth.uid()
  or public.has_workspace_role(id)
);

create policy "workspaces are insertable by platform admins"
on public.workspaces
for insert
to authenticated
with check (public.is_platform_super_admin(auth.uid()));

create policy "workspaces are updatable by platform admins"
on public.workspaces
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));

create policy "workspace memberships are readable by member admin or platform"
on public.workspace_memberships
for select
to authenticated
using (
  user_id = auth.uid()
  or public.has_workspace_role(workspace_id)
);

create policy "workspace memberships are insertable by workspace admins"
on public.workspace_memberships
for insert
to authenticated
with check (
  public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
);

create policy "workspace memberships are updatable by workspace admins"
on public.workspace_memberships
for update
to authenticated
using (
  public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
)
with check (
  public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
);

create table public.workspace_invitations (
  id uuid primary key default extensions.gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 320),
  role text not null check (role in (
    'workspace_admin',
    'workspace_editor',
    'workspace_viewer'
  )),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked', 'expired')),
  token_hash text not null unique check (char_length(token_hash) between 16 and 256),
  invited_by_user_id uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index workspace_invitations_pending_email_idx
on public.workspace_invitations (workspace_id, lower(email))
where status = 'pending';

create index workspace_invitations_workspace_idx
on public.workspace_invitations (workspace_id, status, created_at desc);

alter table public.workspace_invitations enable row level security;

create policy "workspace invitations are readable by workspace admins"
on public.workspace_invitations
for select
to authenticated
using (
  public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
);

create policy "workspace invitations are insertable by workspace admins"
on public.workspace_invitations
for insert
to authenticated
with check (
  invited_by_user_id = auth.uid()
  and public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
);

create policy "workspace invitations are updatable by workspace admins"
on public.workspace_invitations
for update
to authenticated
using (
  public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
)
with check (
  public.has_workspace_role(workspace_id, array['workspace_admin'], auth.uid())
);

create trigger set_workspace_invitations_updated_at
before update on public.workspace_invitations
for each row execute function public.set_updated_at();

create table public.workspace_access_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  requester_user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete set null,
  requested_workspace_name text not null check (
    char_length(requested_workspace_name) between 1 and 160
  ),
  contact text not null default '' check (char_length(contact) <= 320),
  message text not null default '' check (char_length(message) <= 4000),
  status text not null default 'new'
    check (status in ('new', 'approved', 'rejected', 'archived')),
  reviewed_by_user_id uuid references auth.users(id) on delete set null,
  review_note text not null default '' check (char_length(review_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index workspace_access_requests_status_idx
on public.workspace_access_requests (status, created_at desc);

create index workspace_access_requests_requester_idx
on public.workspace_access_requests (requester_user_id, created_at desc);

alter table public.workspace_access_requests enable row level security;

create policy "workspace access requests are insertable by requester"
on public.workspace_access_requests
for insert
to authenticated
with check (requester_user_id = auth.uid());

create policy "workspace access requests are readable by requester or platform"
on public.workspace_access_requests
for select
to authenticated
using (
  requester_user_id = auth.uid()
  or public.is_platform_super_admin(auth.uid())
);

create policy "workspace access requests are updatable by platform admins"
on public.workspace_access_requests
for update
to authenticated
using (public.is_platform_super_admin(auth.uid()))
with check (public.is_platform_super_admin(auth.uid()));

create trigger set_workspace_access_requests_updated_at
before update on public.workspace_access_requests
for each row execute function public.set_updated_at();

create table public.programs (
  id uuid primary key default extensions.gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  status text not null default 'draft' check (status in ('draft', 'ready', 'archived')),
  date_label text not null default '' check (char_length(date_label) <= 120),
  created_by_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index programs_workspace_idx
on public.programs (workspace_id, status, updated_at desc);

alter table public.programs enable row level security;

create trigger set_programs_updated_at
before update on public.programs
for each row execute function public.set_updated_at();

create or replace function public.can_access_program(
  check_program_id uuid,
  allowed_roles text[] default array[
    'workspace_admin',
    'workspace_editor',
    'workspace_viewer'
  ],
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.programs program
    where program.id = check_program_id
      and public.has_workspace_role(
        program.workspace_id,
        allowed_roles,
        check_user_id
      )
  );
$$;

create policy "programs are readable by workspace members"
on public.programs
for select
to authenticated
using (public.has_workspace_role(workspace_id));

create policy "programs are insertable by workspace editors"
on public.programs
for insert
to authenticated
with check (
  created_by_user_id = auth.uid()
  and public.has_workspace_role(
    workspace_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
);

create policy "programs are updatable by workspace editors"
on public.programs
for update
to authenticated
using (
  public.has_workspace_role(
    workspace_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
)
with check (
  public.has_workspace_role(
    workspace_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
);

create table public.program_sections (
  id uuid primary key default extensions.gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  kind text not null check (kind in (
    'announcements',
    'nohas',
    'marsiyas',
    'matam',
    'quran',
    'dua_ziyarat',
    'lecture_notes',
    'custom'
  )),
  title text not null check (char_length(title) between 1 and 160),
  sort_key text not null check (char_length(sort_key) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index program_sections_program_idx
on public.program_sections (program_id, sort_key, id);

alter table public.program_sections enable row level security;

create trigger set_program_sections_updated_at
before update on public.program_sections
for each row execute function public.set_updated_at();

create or replace function public.can_access_program_section(
  check_section_id uuid,
  allowed_roles text[] default array[
    'workspace_admin',
    'workspace_editor',
    'workspace_viewer'
  ],
  check_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.program_sections section_row
    where section_row.id = check_section_id
      and public.can_access_program(
        section_row.program_id,
        allowed_roles,
        check_user_id
      )
  );
$$;

create policy "program sections are readable by workspace members"
on public.program_sections
for select
to authenticated
using (public.can_access_program(program_id));

create policy "program sections are insertable by workspace editors"
on public.program_sections
for insert
to authenticated
with check (
  public.can_access_program(
    program_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
);

create policy "program sections are updatable by workspace editors"
on public.program_sections
for update
to authenticated
using (
  public.can_access_program(
    program_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
)
with check (
  public.can_access_program(
    program_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
);

create table public.program_section_entries (
  id uuid primary key default extensions.gen_random_uuid(),
  section_id uuid not null references public.program_sections(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  content_ref jsonb not null,
  sort_key text not null check (char_length(sort_key) between 1 and 80),
  output_look_override text check (
    output_look_override is null
    or output_look_override in (
      'full',
      'presenter-left',
      'lower-third',
      'lower-third-left',
      'transparent-key',
      'alert-banner'
    )
  ),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index program_section_entries_section_idx
on public.program_section_entries (section_id, sort_key, id);

create index program_section_entries_content_ref_idx
on public.program_section_entries using gin (content_ref);

alter table public.program_section_entries enable row level security;

create policy "program entries are readable by workspace members"
on public.program_section_entries
for select
to authenticated
using (public.can_access_program_section(section_id));

create policy "program entries are insertable by workspace editors"
on public.program_section_entries
for insert
to authenticated
with check (
  public.can_access_program_section(
    section_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
);

create policy "program entries are updatable by workspace editors"
on public.program_section_entries
for update
to authenticated
using (
  public.can_access_program_section(
    section_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
)
with check (
  public.can_access_program_section(
    section_id,
    array['workspace_admin', 'workspace_editor'],
    auth.uid()
  )
);

create trigger set_program_section_entries_updated_at
before update on public.program_section_entries
for each row execute function public.set_updated_at();

create table public.audit_events (
  id uuid primary key default extensions.gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  workspace_id uuid references public.workspaces(id) on delete set null,
  kind text not null check (kind in (
    'workspace_requested',
    'workspace_approved',
    'workspace_rejected',
    'workspace_membership_invited',
    'workspace_membership_updated',
    'program_created',
    'program_section_updated',
    'feedback_triaged',
    'admin_data_edited',
    'moderation_state_changed'
  )),
  target_type text not null check (target_type in (
    'workspace',
    'workspace_membership',
    'program',
    'program_section',
    'program_section_entry',
    'feedback_report',
    'corpus_item',
    'admin_record'
  )),
  target_id text not null check (char_length(target_id) between 1 and 200),
  reason text not null default '' check (char_length(reason) <= 2000),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now(),
  check (
    kind not in ('admin_data_edited', 'moderation_state_changed')
    or char_length(btrim(reason)) > 0
  ),
  check (
    kind <> 'admin_data_edited'
    or after_data is not null
  )
);

create index audit_events_workspace_idx
on public.audit_events (workspace_id, created_at desc)
where workspace_id is not null;

create index audit_events_kind_idx
on public.audit_events (kind, created_at desc);

create index audit_events_target_idx
on public.audit_events (target_type, target_id, created_at desc);

alter table public.audit_events enable row level security;

create policy "audit events are readable by workspace members or platform"
on public.audit_events
for select
to authenticated
using (
  public.is_platform_super_admin(auth.uid())
  or (
    workspace_id is not null
    and public.has_workspace_role(workspace_id)
  )
);

create policy "audit events are insertable by authorized actors"
on public.audit_events
for insert
to authenticated
with check (
  actor_user_id = auth.uid()
  and (
    public.is_platform_super_admin(auth.uid())
    or (
      workspace_id is not null
      and public.has_workspace_role(
        workspace_id,
        array['workspace_admin', 'workspace_editor'],
        auth.uid()
      )
    )
  )
);

create table public.feedback_events (
  id uuid primary key default extensions.gen_random_uuid(),
  feedback_report_id uuid not null references public.feedback_reports(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  kind text not null check (kind in ('triaged', 'resolved', 'archived', 'commented')),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);

create index feedback_events_report_idx
on public.feedback_events (feedback_report_id, created_at desc);

alter table public.feedback_events enable row level security;

create policy "feedback reports are readable by platform admins"
on public.feedback_reports
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "feedback events are readable by platform admins"
on public.feedback_events
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

create policy "feedback events are insertable by platform admins"
on public.feedback_events
for insert
to authenticated
with check (
  actor_user_id = auth.uid()
  and public.is_platform_super_admin(auth.uid())
);

create policy "corpus items are readable by platform admins"
on public.corpus_items
for select
to authenticated
using (public.is_platform_super_admin(auth.uid()));

grant select on public.platform_admin_grants to authenticated;
grant select, insert, update on public.workspaces to authenticated;
grant select, insert, update on public.workspace_memberships to authenticated;
grant select, insert, update on public.workspace_invitations to authenticated;
grant select, insert, update on public.workspace_access_requests to authenticated;
grant select, insert, update on public.programs to authenticated;
grant select, insert, update on public.program_sections to authenticated;
grant select, insert, update on public.program_section_entries to authenticated;
grant select, insert on public.audit_events to authenticated;
grant select, insert on public.feedback_events to authenticated;
