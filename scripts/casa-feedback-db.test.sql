-- Run on an isolated test database, after the survey migration.
begin;
set local role service_role;
insert into public.casa_feedback_responses (id, respondent_name, phone, relationship, answers, consent_version)
values ('eb95e69c-14dd-43b3-aacf-21c68d9d0076', 'Pessoa de Teste', '54999990000', 'visitante', '{"ratings":{"louvor":5}}', '2026-12-v1')
on conflict (id) do nothing;
insert into public.casa_feedback_responses (id, respondent_name, phone, relationship, answers, consent_version)
values ('eb95e69c-14dd-43b3-aacf-21c68d9d0076', 'Tentativa repetida', '54999990000', 'visitante', '{}', '2026-12-v1')
on conflict (id) do nothing;
do $$
begin
  if (select respondent_name from public.casa_feedback_responses where id = 'eb95e69c-14dd-43b3-aacf-21c68d9d0076') is distinct from 'Pessoa de Teste' then
    raise exception 'Expected initial submission, not overwritten by retry';
  end if;
end $$;
reset role;
do $$
declare role_name text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    if has_table_privilege(role_name, 'public.casa_feedback_responses', 'SELECT') or
       has_table_privilege(role_name, 'public.casa_feedback_responses', 'INSERT') then
      raise exception 'Unexpected access granted to %', role_name;
    end if;
  end loop;
  if not (select relrowsecurity from pg_class where oid = 'public.casa_feedback_responses'::regclass) then
    raise exception 'RLS must be enabled';
  end if;
  if has_table_privilege('service_role', 'public.casa_feedback_responses', 'UPDATE,DELETE') then
    raise exception 'The web server must not rewrite survey responses';
  end if;
end $$;
rollback;
