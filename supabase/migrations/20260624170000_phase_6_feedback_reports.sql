create table public.feedback_reports (
  id uuid primary key default extensions.gen_random_uuid(),
  client_report_id text not null check (char_length(client_report_id) between 1 and 160),
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('bug', 'feedback')),
  message text not null check (char_length(message) between 1 and 4000),
  contact text not null default '' check (char_length(contact) <= 200),
  reproduction_steps text not null default '' check (char_length(reproduction_steps) <= 4000),
  app_context jsonb not null default '{}'::jsonb,
  status text not null default 'new'
    check (status in ('new', 'triaged', 'resolved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index feedback_reports_created_idx
on public.feedback_reports (created_at desc);

create index feedback_reports_status_created_idx
on public.feedback_reports (status, created_at desc);

create index feedback_reports_user_created_idx
on public.feedback_reports (user_id, created_at desc)
where user_id is not null;

alter table public.feedback_reports enable row level security;

create policy "feedback reports are insertable by guests and users"
on public.feedback_reports
for insert
to anon, authenticated
with check (
  (auth.uid() is null and user_id is null)
  or (auth.uid() is not null and (user_id is null or user_id = auth.uid()))
);

create trigger set_feedback_reports_updated_at
before update on public.feedback_reports
for each row execute function public.set_updated_at();

grant insert on public.feedback_reports to anon, authenticated;
