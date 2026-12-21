-- Run on an isolated test database after the overview migration.
begin;
set local role service_role;

do $$
begin
  if public.casa_feedback_overview() is distinct from '{"total":0,"ratings":{},"facets":{}}'::jsonb then
    raise exception 'Expected empty dashboard';
  end if;
end $$;

insert into public.casa_feedback_responses (id, respondent_name, phone, relationship, answers, consent_version)
select gen_random_uuid(), 'Nome de Teste Privado', '54999990000', 'membro',
  jsonb_build_object(
    'ratings', case when entry = 31 then '{}'::jsonb else
      jsonb_build_object('oracao', case when entry <= 25 then 5 else 1 end, 'fe', null) end,
    'fasting', case when entry <= 25 then 'frequente' end,
    'homeGroup', case when entry > 25 then 'sim' else '' end,
    'channels', jsonb_build_array('app'),
    'ministries', jsonb_build_array('louvor', 'louvor'),
    'text', jsonb_build_object('solicitacao', 'Texto de Teste Privado')
  ), '2026-12-v1'
from generate_series(1, 31) as entries(entry);

do $$
declare
  summary jsonb := public.casa_feedback_overview();
begin
  if summary -> 'total' is distinct from '31'::jsonb then
    raise exception 'Overview did not include all 31 responses';
  end if;
  if summary #> '{ratings,oracao}' is distinct from '{"rated":30,"points":130,"distribution":{"1":5,"5":25}}'::jsonb
    or (summary -> 'ratings') ? 'fe' then
    raise exception 'Incorrect rating counts or skipped ratings were counted';
  end if;
  if summary #> '{facets,ministries,louvor}' is distinct from '31'::jsonb
    or summary #> '{facets,channels,app}' is distinct from '31'::jsonb
    or summary #> '{facets,fasting,frequente}' is distinct from '25'::jsonb
    or summary #> '{facets,homeGroup,sim}' is distinct from '6'::jsonb
    or summary #> '{facets,relationship,membro}' is distinct from '31'::jsonb then
    raise exception 'Incorrect survey choices';
  end if;
  if summary::text like '%Nome de Teste Privado%' or summary::text like '%Texto de Teste Privado%'
    or summary::text like '%54999990000%' then
    raise exception 'Personal data leaked into summary';
  end if;
end $$;

reset role;
do $$
begin
  if has_function_privilege('anon', 'public.casa_feedback_overview()', 'execute')
    or has_function_privilege('authenticated', 'public.casa_feedback_overview()', 'execute')
    or not has_function_privilege('service_role', 'public.casa_feedback_overview()', 'execute')
    or (select prosecdef from pg_proc where oid = 'public.casa_feedback_overview()'::regprocedure) then
    raise exception 'Unexpected access configuration for survey summary';
  end if;
end $$;
rollback;
