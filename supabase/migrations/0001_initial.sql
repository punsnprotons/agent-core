create extension if not exists pgcrypto;
create extension if not exists vector;

create table if not exists conversations (
  id text primary key,
  channel text not null,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id text not null,
  channel text not null,
  role text not null,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx on messages (conversation_id, created_at);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  status text not null default 'open',
  due_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists approvals (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists approvals_status_created_idx on approvals (status, created_at);

create table if not exists schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  cadence text not null,
  timezone text not null default 'Asia/Singapore',
  status text not null default 'pending',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  content text not null,
  source text not null default 'agent',
  status text not null default 'active',
  embedding vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists memories_status_created_idx on memories (status, created_at desc);

create table if not exists memory_proposals (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  reason text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists channel_identities (
  id uuid primary key default gen_random_uuid(),
  channel text not null,
  external_id text not null,
  display_name text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (channel, external_id)
);

create table if not exists audit_events (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_created_idx on audit_events (created_at desc);

create table if not exists processed_webhook_updates (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  external_id text not null,
  created_at timestamptz not null default now(),
  unique (source, external_id)
);

create table if not exists outbox_status (
  id uuid primary key default gen_random_uuid(),
  channel text not null,
  idempotency_key text not null unique,
  status text not null default 'pending',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists rate_limits (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  bucket text not null,
  count integer not null default 0,
  reset_at timestamptz not null,
  unique (subject, bucket)
);
