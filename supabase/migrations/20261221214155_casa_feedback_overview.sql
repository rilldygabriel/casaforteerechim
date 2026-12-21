-- The application only calls this aggregate after the owner-only check.
-- No names, phone numbers, or free-text responses leave this function.
create function public.casa_feedback_overview()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with survey as materialized (
    select relationship, answers -> 'ratings' as ratings,
      answers ->> 'fasting' as fasting, answers ->> 'homeGroup' as home_group,
      answers -> 'channels' as channels, answers -> 'ministries' as ministries
    from public.casa_feedback_responses
  ),
  ratings_by_score as (
    select rating.key as question, rating.value::numeric::integer as score, count(*) as votes
    from survey s
    cross join lateral jsonb_each(
      case when jsonb_typeof(s.ratings) = 'object' then s.ratings else '{}'::jsonb end
    ) rating
    where rating.value in ('1'::jsonb, '2'::jsonb, '3'::jsonb, '4'::jsonb, '5'::jsonb)
    group by 1, 2
  ),
  ratings_by_question as (
    select question, sum(votes)::bigint as rated, sum(score * votes)::bigint as points,
      jsonb_object_agg(score::text, votes) as distribution
    from ratings_by_score
    group by question
  ),
  selections as (
    select choice.dimension, choice.option_key
    from survey s
    cross join lateral (values ('relationship', s.relationship), ('fasting', s.fasting), ('homeGroup', s.home_group)) choice(dimension, option_key)
    where choice.option_key is not null and choice.option_key <> ''
    union all
    select choice.dimension, item.option_key
    from survey s
    cross join lateral (values ('channels', s.channels), ('ministries', s.ministries)) choice(dimension, items)
    cross join lateral (
      select distinct option_key
      from jsonb_array_elements_text(
        case when jsonb_typeof(choice.items) = 'array' then choice.items else '[]'::jsonb end
      ) items(option_key)
      where option_key is not null and option_key <> ''
    ) item
  ),
  selection_counts as (
    select dimension, option_key, count(*) as votes
    from selections
    group by dimension, option_key
  ),
  dimensions as (
    select dimension, jsonb_object_agg(option_key, votes) as counts
    from selection_counts
    group by dimension
  )
  select jsonb_build_object(
    'total', (select count(*) from survey),
    'ratings', coalesce(
      (select jsonb_object_agg(question, jsonb_build_object(
        'rated', rated, 'points', points, 'distribution', distribution
      )) from ratings_by_question),
      '{}'::jsonb
    ),
    'facets', coalesce((select jsonb_object_agg(dimension, counts) from dimensions), '{}'::jsonb)
  );
$$;

revoke all on function public.casa_feedback_overview() from public, anon, authenticated, service_role;
grant execute on function public.casa_feedback_overview() to service_role;
