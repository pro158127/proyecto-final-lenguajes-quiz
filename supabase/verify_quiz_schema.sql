do $verify$
declare
  answer_function regprocedure;
  function_is_definer boolean;
  function_settings text[];
begin
  if to_regclass('public.game_sessions') is null then
    raise exception 'Missing table: public.game_sessions';
  end if;
  if to_regclass('public.game_results') is null then
    raise exception 'Missing table: public.game_results';
  end if;

  if exists (
    select required.table_name, required.column_name
    from (values
      ('game_sessions', 'id'),
      ('game_sessions', 'alias'),
      ('game_sessions', 'current_position'),
      ('game_sessions', 'answers'),
      ('game_sessions', 'status'),
      ('game_sessions', 'last_question_id'),
      ('game_sessions', 'last_option_id'),
      ('game_sessions', 'last_response'),
      ('game_sessions', 'created_at'),
      ('game_sessions', 'expires_at'),
      ('game_results', 'id'),
      ('game_results', 'sequence'),
      ('game_results', 'game_id'),
      ('game_results', 'alias'),
      ('game_results', 'correct_count'),
      ('game_results', 'score'),
      ('game_results', 'created_at')
    ) as required(table_name, column_name)
    left join information_schema.columns actual
      on actual.table_schema = 'public'
      and actual.table_name = required.table_name
      and actual.column_name = required.column_name
    where actual.column_name is null
  ) then
    raise exception 'The quiz schema is missing one or more required columns';
  end if;

  if not exists (
    select 1 from pg_class
    where oid = 'public.game_sessions'::regclass
      and relrowsecurity
  ) or not exists (
    select 1 from pg_class
    where oid = 'public.game_results'::regclass
      and relrowsecurity
  ) then
    raise exception 'Row Level Security must be enabled on both quiz tables';
  end if;

  if exists (
    select 1
    from pg_policies policy_row
    cross join lateral unnest(policy_row.roles) as policy_role(role_name)
    where policy_row.schemaname = 'public'
      and policy_row.tablename in ('game_sessions', 'game_results')
      and policy_role.role_name::text in ('public', 'anon', 'authenticated')
  ) then
    raise exception 'Quiz tables must not expose policies to public, anon, or authenticated';
  end if;

  if has_table_privilege('anon', 'public.game_sessions', 'SELECT')
     or has_table_privilege('anon', 'public.game_sessions', 'INSERT')
     or has_table_privilege('anon', 'public.game_sessions', 'UPDATE')
     or has_table_privilege('anon', 'public.game_sessions', 'DELETE')
     or has_table_privilege('anon', 'public.game_results', 'SELECT')
     or has_table_privilege('anon', 'public.game_results', 'INSERT')
     or has_table_privilege('anon', 'public.game_results', 'UPDATE')
     or has_table_privilege('anon', 'public.game_results', 'DELETE')
     or has_table_privilege('authenticated', 'public.game_sessions', 'SELECT')
     or has_table_privilege('authenticated', 'public.game_sessions', 'INSERT')
     or has_table_privilege('authenticated', 'public.game_sessions', 'UPDATE')
     or has_table_privilege('authenticated', 'public.game_sessions', 'DELETE')
     or has_table_privilege('authenticated', 'public.game_results', 'SELECT')
     or has_table_privilege('authenticated', 'public.game_results', 'INSERT')
     or has_table_privilege('authenticated', 'public.game_results', 'UPDATE')
     or has_table_privilege('authenticated', 'public.game_results', 'DELETE') then
    raise exception 'anon and authenticated must not have direct access to quiz tables';
  end if;

  if not has_table_privilege('service_role', 'public.game_sessions', 'SELECT')
     or not has_table_privilege('service_role', 'public.game_sessions', 'INSERT')
     or not has_table_privilege('service_role', 'public.game_results', 'SELECT') then
    raise exception 'service_role is missing required quiz table privileges';
  end if;

  if not exists (
    select 1
    from pg_constraint constraint_row
    join pg_attribute column_row
      on column_row.attrelid = constraint_row.conrelid
      and column_row.attname = 'game_id'
      and not column_row.attisdropped
    where constraint_row.conrelid = 'public.game_results'::regclass
      and constraint_row.contype = 'u'
      and constraint_row.conkey = array[column_row.attnum]::smallint[]
  ) then
    raise exception 'game_results.game_id must have a unique constraint';
  end if;

  if to_regclass('public.game_results_leaderboard_idx') is null then
    raise exception 'Missing leaderboard index: public.game_results_leaderboard_idx';
  end if;

  answer_function := to_regprocedure(
    'public.apply_game_answer(uuid,integer,text,text,integer,jsonb,text,jsonb,jsonb)'
  );
  if answer_function is null then
    raise exception 'Missing function: public.apply_game_answer';
  end if;

  select proc_row.prosecdef, proc_row.proconfig
    into function_is_definer, function_settings
  from pg_proc proc_row
  where proc_row.oid = answer_function;

  if not function_is_definer then
    raise exception 'apply_game_answer must run as SECURITY DEFINER';
  end if;
  if not coalesce(function_settings @> array['search_path=public, pg_temp'], false) then
    raise exception 'apply_game_answer must pin search_path to public, pg_temp';
  end if;
  if not has_function_privilege('service_role', answer_function, 'EXECUTE') then
    raise exception 'service_role must be able to execute apply_game_answer';
  end if;
  if has_function_privilege('anon', answer_function, 'EXECUTE')
     or has_function_privilege('authenticated', answer_function, 'EXECUTE')
     or exists (
       select 1
       from pg_proc proc_row
       cross join lateral aclexplode(
         coalesce(proc_row.proacl, acldefault('f', proc_row.proowner))
       ) privilege
       where proc_row.oid = answer_function
         and privilege.grantee = 0
         and privilege.privilege_type = 'EXECUTE'
     ) then
    raise exception 'apply_game_answer must not be executable by public, anon, or authenticated';
  end if;

  raise notice 'Quiz schema and access checks passed';
end;
$verify$;
