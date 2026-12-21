create table public.casa_feedback_responses (
  id uuid primary key,
  created_at timestamptz not null default now(),
  respondent_name text not null check (char_length(respondent_name) between 2 and 100),
  phone text not null check (phone ~ '^[1-9]{2}9[0-9]{8}$'),
  relationship text not null check (relationship in ('membro', 'frequento', 'visitante', 'ainda_nao_visitei')),
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) <= 16000),
  contact_allowed boolean not null default false,
  consent_version text not null check (consent_version = '2026-12-v1')
);

create index casa_feedback_created_idx on public.casa_feedback_responses (created_at desc, id desc);

alter table public.casa_feedback_responses enable row level security;
revoke all on public.casa_feedback_responses from public, anon, authenticated, service_role;
grant select, insert on public.casa_feedback_responses to service_role;
