-- URLs con nombre para la web (quefalta-web): /supermercados/<cadena>/p/<slug>/ y
-- /supermercados/<cadena>/<categoría>/. Ver quefalta-web/docs/PLAN-ESTRUCTURA-WEB.md, fase 3.
--
-- Una vez asignado, un slug NO cambia aunque la cadena renombre el producto: la
-- URL es estable. La compilación de la web llama a assign_web_slugs con los ids
-- que necesita; la función crea los que faltan y devuelve todos.
--
-- El slug se calcula aquí, a partir del nombre guardado en la tabla de la cadena,
-- nunca del cliente: así nadie puede dar a un producto real una URL inventada.
-- Aplicada el 2026-11-27.

create table if not exists public.web_slugs (
  kind        text not null check (kind in ('product', 'category')),
  store       text not null,
  ref_id      text not null,
  slug        text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 90),
  source_name text,
  created_at  timestamptz not null default now(),
  primary key (kind, store, ref_id),
  unique (kind, store, slug)
);

comment on table public.web_slugs is
  'URL con nombre de cada producto/categoría en la web. Inmutable: solo se escribe con assign_web_slugs().';

alter table public.web_slugs enable row level security;

drop policy if exists "web_slugs lectura pública" on public.web_slugs;
create policy "web_slugs lectura pública" on public.web_slugs for select using (true);
-- Sin políticas de escritura: solo assign_web_slugs (security definer) escribe.

-- «Aceite de oliva 0,4º Hacendado» → «aceite-de-oliva-0-4-hacendado» (máx. 80, sin cortar palabras).
create or replace function public.web_slugify(p_text text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  with base as (
    select trim(both '-' from regexp_replace(
      lower(extensions.unaccent(
        replace(replace(replace(replace(replace(coalesce(p_text, ''), '&', ' y '), 'º', ''), 'ª', ''), '''', ''), '’', '')
      )),
      '[^a-z0-9]+', '-', 'g'
    )) as s
  )
  select case
    when length(s) <= 80 then s
    -- Corta en el último guion antes de 80 para no partir una palabra.
    else trim(both '-' from regexp_replace(left(s, 81), '-[^-]*$', ''))
  end
  from base;
$$;

create or replace function public.assign_web_slugs(p_kind text, p_store text, p_ids text[])
returns table (ref_id text, slug text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_prefix text;
  v_table  text;
  v_name_col text;
  r record;
  v_base text;
  v_slug text;
  v_n int;
begin
  if p_kind not in ('product', 'category') then
    raise exception 'kind no válido: %', p_kind;
  end if;
  -- Lista cerrada de cadenas (clave de la web → prefijo de sus tablas): nada del
  -- cliente llega al SQL dinámico sin pasar por aquí.
  v_prefix := case p_store
    when 'mercadona' then 'mercadona' when 'carrefour' then 'carrefour' when 'dia' then 'dia'
    when 'aldi' then 'aldi' when 'alcampo' then 'alcampo' when 'consum' then 'consum'
    when 'eroski' then 'eroski' when 'esclat' then 'bonpreu' when 'bonarea' then 'bonarea'
    when 'sorli' then 'sorli' when 'caprabo' then 'caprabo' when 'condis' then 'condis'
    when 'ametller' then 'ametller' when 'plusfresc' then 'plusfresc' when 'gadis' then 'gadis'
    when 'froiz' then 'froiz' when 'ahorramas' then 'ahorramas' when 'eljamon' then 'eljamon'
    when 'hiperdino' then 'hiperdino' when 'bm' then 'bm' when 'lidl' then 'lidl'
  end;
  if v_prefix is null then
    raise exception 'cadena no válida: %', p_store;
  end if;
  if coalesce(array_length(p_ids, 1), 0) > 5000 then
    raise exception 'como mucho 5000 ids por llamada';
  end if;

  v_table := v_prefix || case p_kind when 'product' then '_products' else '_categories' end;
  v_name_col := case p_kind when 'product' then 'display_name' else 'name' end;

  -- Ids pedidos que existen en la cadena y aún no tienen slug, con su nombre
  -- (y, en productos, el formato si la tabla lo guarda).
  for r in execute format(
    'select t.id::text as ref_id, t.%1$I as name,
            case when %3$L = ''product'' then to_jsonb(t)->>''packaging'' end as format
       from %2$I t
      where t.id::text = any($1)
        and not exists (select 1 from public.web_slugs w
                         where w.kind = $2 and w.store = $3 and w.ref_id = t.id::text)
      order by t.id::text',
    v_name_col, v_table, p_kind)
    using p_ids, p_kind, p_store
  loop
    v_base := nullif(public.web_slugify(r.name), '');
    if v_base is null then
      v_base := case p_kind when 'product' then 'producto' else 'categoria' end;
    end if;
    -- El formato va siempre en la URL si el nombre no lo lleva ya
    -- («aceite-de-oliva-0-4-hacendado-garrafa-5-l»). Si aun así está ocupado, -2, -3…
    if nullif(public.web_slugify(r.format), '') is not null
       and position(public.web_slugify(r.format) in v_base) = 0 then
      v_base := public.web_slugify(v_base || ' ' || r.format);
    end if;
    v_slug := v_base;
    v_n := 1;
    while exists (select 1 from public.web_slugs w where w.kind = p_kind and w.store = p_store and w.slug = v_slug) loop
      v_n := v_n + 1;
      v_slug := v_base || '-' || v_n;
    end loop;
    insert into public.web_slugs (kind, store, ref_id, slug, source_name)
    values (p_kind, p_store, r.ref_id, v_slug, r.name)
    on conflict do nothing;
  end loop;

  return query
    select w.ref_id, w.slug
      from public.web_slugs w
     where w.kind = p_kind and w.store = p_store and w.ref_id = any(p_ids);
end;
$$;

revoke all on function public.assign_web_slugs(text, text, text[]) from public;
-- Solo anon (la compilación de la web, que no tiene otra clave) y service_role.
-- El aviso del linter «SECURITY DEFINER ejecutable por anon» es intencionado: la
-- función solo crea slugs a partir de nombres reales y nunca modifica los existentes.
grant execute on function public.assign_web_slugs(text, text, text[]) to anon, service_role;
grant execute on function public.web_slugify(text) to anon, authenticated, service_role;
