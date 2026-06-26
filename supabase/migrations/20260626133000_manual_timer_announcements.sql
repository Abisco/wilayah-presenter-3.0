alter table public.saved_announcements
  add column content_mode text not null default 'static_text'
    check (content_mode in ('static_text', 'manual_timer')),
  add column timer_label text,
  add column timer_duration_seconds integer,
  add column timer_supporting_text text not null default '';

alter table public.saved_announcements
  drop constraint if exists saved_announcements_primary_text_check;

alter table public.saved_announcements
  add constraint saved_announcements_primary_text_check
  check (
    (
      content_mode = 'static_text'
      and char_length(primary_text) between 1 and 8000
    )
    or (
      content_mode = 'manual_timer'
      and char_length(primary_text) <= 8000
    )
  ),
  add constraint saved_announcements_timer_duration_check
  check (
    timer_duration_seconds is null
    or timer_duration_seconds between 1 and 43200
  ),
  add constraint saved_announcements_manual_timer_fields_check
  check (
    content_mode = 'static_text'
    or (
      kind = 'announcement'
      and timer_label is not null
      and char_length(btrim(timer_label)) between 1 and 120
      and timer_duration_seconds is not null
      and char_length(timer_supporting_text) <= 8000
    )
  ),
  add constraint saved_announcements_static_timer_fields_check
  check (
    content_mode = 'manual_timer'
    or (
      timer_label is null
      and timer_duration_seconds is null
      and timer_supporting_text = ''
    )
  );
