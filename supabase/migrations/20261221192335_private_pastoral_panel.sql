-- Avaliações privadas, isoladas das fichas, dos grupos e das permissões da igreja.
create table public.pastoral_panel (
  owner_id uuid primary key references auth.users(id) on delete restrict
    check (owner_id = '34944370-8853-4c1b-866b-8c80b4e59829'::uuid),
  version integer not null default 0 check (version >= 0),
  state jsonb not null default '{"profiles":{},"links":[],"extra":[],"ministries":[]}'::jsonb
    check (jsonb_typeof(state) = 'object' and state ?& array['profiles','links','extra','ministries']
      and jsonb_typeof(state->'profiles')='object' and jsonb_typeof(state->'links')='array'
      and jsonb_typeof(state->'extra')='array' and jsonb_typeof(state->'ministries')='array'),
  updated_at timestamptz not null default now()
);
alter table public.pastoral_panel enable row level security;
revoke all on public.pastoral_panel from public, anon, authenticated, service_role;
grant select, update (state, version, updated_at) on public.pastoral_panel to authenticated;
create policy pastoral_panel_read on public.pastoral_panel for select to authenticated
 using (owner_id=(select auth.uid()) and exists (
  select 1 from public.member_profiles p where p.user_id=(select auth.uid())
   and p.is_admin and p.approval_status='approved'
 ));
create policy pastoral_panel_update on public.pastoral_panel for update to authenticated
 using (owner_id=(select auth.uid()) and exists (
  select 1 from public.member_profiles p where p.user_id=(select auth.uid())
   and p.is_admin and p.approval_status='approved'
 ))
 with check (owner_id=(select auth.uid()) and owner_id = '34944370-8853-4c1b-866b-8c80b4e59829'::uuid);
insert into public.pastoral_panel(owner_id)
 values ('34944370-8853-4c1b-866b-8c80b4e59829');

-- O servidor só consulta este diretório depois de verificar a conta.
-- Sem caminho de foto, mensagens, notas dos encontros ou credenciais.
create function public.pastoral_panel_directory() returns jsonb
language sql stable security invoker set search_path = '' as $$
select jsonb_build_object(
 'people', coalesce((select jsonb_agg(to_jsonb(profiles)) from (
  select p.user_id id,coalesce(nullif(trim(p.full_name),''),'Sem nome') as name,
    p.phone,p.email,p.instagram,p.birth_date,p.address,p.gender,p.married,p.spouse_name,
    p.church_since_month,p.jesus_year,p.baptized,p.attended_other_church,p.previous_church_name,
    p.previous_ministry,p.has_discipler,p.serves_ministry,p.profile_completed,
    p.church_status as status,p.approved_at,p.created_at,(p.photo_url is not null) as photo,
    array(select g.group_key from public.member_group_memberships g where g.member_id=p.user_id order by 1) groups,
    array(select m.ministry_key from public.ministry_members m where m.member_id=p.user_id order by 1) ministries,
    array(select l.ministry_key from public.ministry_leaders l where l.member_id=p.user_id order by 1) leads,
    exists(select 1 from public.discipler_roles d where d.member_id=p.user_id) discipler,
    (select r.discipler_id from public.discipleship_relationships r where r.disciple_id=p.user_id and r.ended_at is null order by r.created_at desc limit 1) mentor,
    array(select s.meeting_date from public.discipleship_sessions s join public.discipleship_relationships r on r.id=s.relationship_id where r.disciple_id=p.user_id order by s.meeting_date desc) meetings
  from public.member_profiles p
 ) profiles),'[]'::jsonb),
 'visitors', coalesce((select jsonb_agg(to_jsonb(v)) from (
  select 'visit-'||id as id, coalesce(nullif(trim(nome),''),'Visitante') as name,
  telefone as phone,cidade,bairro,convidado_por,igreja_anterior,passo_fe,data_visita,
  status_acompanhamento,created_at,'visitante' as status from public.visitantes
 ) v),'[]'::jsonb),
 'ministries', coalesce((select jsonb_agg(jsonb_build_object('key',key,'name',name,'active',active) order by sort_order) from public.ministries),'[]'::jsonb),
 'groups',coalesce((select jsonb_agg(jsonb_build_object('key',key,'name',name) order by sort_order) from public.member_groups),'[]'::jsonb)
);
$$;
revoke all on function public.pastoral_panel_directory() from public, anon, authenticated;
grant execute on function public.pastoral_panel_directory() to service_role;
