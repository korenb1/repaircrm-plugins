-- ============================================================
-- TurboSMS plugin schema.
--
-- Idempotent on purpose: the installer (src/lib/plugins/installer.ts) may
-- replay this file on a database where the tables already exist, because
-- this schema originally shipped as core migration
-- 20261210000000_plugins_turbosms.sql before plugins had their own
-- migration timeline. Every statement below is safe to re-run.
--
-- These tables are unprefixed for the same historical reason. New plugins
-- must name their objects plugin_<key>_* so uninstall can be automated.
-- ============================================================

-- ------------------------------------------------------------
-- Message templates
-- ------------------------------------------------------------
create table if not exists sms_templates (
  id         bigint generated always as identity primary key,
  name       text not null,
  message    text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists sms_templates_set_updated_at on sms_templates;
create trigger sms_templates_set_updated_at
  before update on sms_templates
  for each row execute function set_updated_at();

alter table sms_templates enable row level security;
drop policy if exists sms_templates_authenticated_all on sms_templates;
create policy sms_templates_authenticated_all on sms_templates
  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on sms_templates
  to authenticated, service_role;
grant usage, select on sequence sms_templates_id_seq
  to authenticated, service_role;

-- ------------------------------------------------------------
-- Status -> template mapping (at most one template per status)
-- ------------------------------------------------------------
create table if not exists status_sms_templates (
  status_key  text primary key references ticket_statuses(key) on delete cascade,
  template_id bigint not null references sms_templates(id) on delete cascade,
  created_at  timestamptz not null default now()
);

alter table status_sms_templates enable row level security;
drop policy if exists status_sms_templates_authenticated_all on status_sms_templates;
create policy status_sms_templates_authenticated_all on status_sms_templates
  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on status_sms_templates
  to authenticated, service_role;

-- ------------------------------------------------------------
-- Per-recipient SMS delivery log
-- ------------------------------------------------------------
create table if not exists sms_messages (
  id                  bigint generated always as identity primary key,
  ticket_id           bigint references tickets on delete cascade,
  contact_id          bigint references contacts on delete set null,
  template_id         bigint references sms_templates(id) on delete set null,
  phone               text not null,           -- E.164 as stored on the contact
  body                text not null,
  provider_message_id text,                    -- TurboSMS message_id (UUID)
  -- pending -> sent -> delivered | undelivered; failed = never accepted.
  status              text not null default 'pending'
    check (status in ('pending','sent','delivered','undelivered','failed')),
  provider_status     text,                    -- last raw TurboSMS status label
  error               text,
  event_id            bigint references ticket_events(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists sms_messages_ticket_id_idx
  on sms_messages (ticket_id, created_at);
create index if not exists sms_messages_provider_id_idx
  on sms_messages (provider_message_id);

drop trigger if exists sms_messages_set_updated_at on sms_messages;
create trigger sms_messages_set_updated_at
  before update on sms_messages
  for each row execute function set_updated_at();

alter table sms_messages enable row level security;
drop policy if exists sms_messages_authenticated_all on sms_messages;
create policy sms_messages_authenticated_all on sms_messages
  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on sms_messages
  to authenticated, service_role;
grant usage, select on sequence sms_messages_id_seq
  to authenticated, service_role;

-- ------------------------------------------------------------
-- Plugin row
-- ------------------------------------------------------------
insert into plugins (key) values ('turbosms')
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- Timeline: allow the 'sms' event kind.
--
-- Guarded so a later core migration that widens this constraint is not
-- narrowed back by replaying this file.
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'ticket_events_kind_check'
      and conrelid = 'ticket_events'::regclass
      and pg_get_constraintdef(oid) like '%''sms''%'
  ) then
    alter table ticket_events drop constraint if exists ticket_events_kind_check;
    alter table ticket_events add constraint ticket_events_kind_check
      check (kind in (
        'created','status_changed','item_added','item_removed',
        'invoice_added','payment_added','comment','attachment','sms'
      ));
  end if;
end $$;
