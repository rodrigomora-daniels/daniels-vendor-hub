-- Commissions module (contingency payroll calculator). Super Admin only by default.
-- Mirrors Infinity M041 rules (tiers on Retail+Services) and adds the 2027 goal-based scheme + tier bonus.
-- Input: line-level "Salesperson Commission Report" CSV (the one Rey uses). Output: per-seller statements, reconciled to Infinity.

create table if not exists public.comm_cfg(k text primary key, v text not null);
insert into public.comm_cfg(k,v) values
 ('thr','69999.99'),      -- today's Infinity threshold (Retail+Services, delivered)
 ('merch_blend','4.91'),  -- % of profit used only when a line's category rate is unknown
 ('war_hi','15'),('war_lo','5'),('svc','3'),   -- warranties/FP/debt-cancel at/above vs below threshold; delivery
 ('pb_rate','15'),        -- Profit Booster commission % of PB amount (as paid in Nov-2026)
 ('t1','1'),('t2','1.15'),('t3','1.3'),        -- bonus tiers as multiples of goal
 ('r1','1.5'),('r2','2.5'),('r3','3.5'),       -- bonus % of sales above each tier start (marginal)
 ('cap','750')            -- monthly bonus cap per seller
on conflict (k) do nothing;

create table if not exists public.comm_meta(
  mes date not null, tienda text not null, meta numeric not null,
  estado text not null default 'draft',   -- draft | approved
  primary key(mes,tienda));

create table if not exists public.comm_fte(
  mes date not null, codigo text not null, fte numeric not null default 1, nota text,
  primary key(mes,codigo));

create table if not exists public.comm_cargas(
  id bigserial primary key, mes date not null, archivo text, lineas int default 0,
  base_total numeric, erp_total numeric, cargado_por uuid, cargado_en timestamptz default now());

create table if not exists public.comm_lineas(
  id bigserial primary key, carga_id bigint not null references public.comm_cargas(id) on delete cascade,
  tienda text, codigo text, vendedor text, factura text, f_esc date, f_ent date, f_post date,
  sku text, modelo text, qty numeric,
  base numeric default 0,       -- Total Comm Retail$ + Service
  profit numeric default 0, pct numeric default 0, merch_comm numeric default 0,
  ew_ret numeric default 0, ew_comm numeric default 0, spiff numeric default 0,
  fp_ret numeric default 0, fp_comm numeric default 0,
  dl_ret numeric default 0, dl_comm numeric default 0,
  dc_ret numeric default 0, dc_comm numeric default 0,
  erp_total numeric default 0, pb_amt numeric default 0, pb_comm numeric default 0);
create index if not exists comm_lineas_carga on public.comm_lineas(carga_id);

create table if not exists public.comm_sku_rate(sku text primary key, rate numeric not null, mes date);

do $$ declare t text; begin
  foreach t in array array['comm_cfg','comm_meta','comm_fte','comm_cargas','comm_lineas','comm_sku_rate'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

create or replace function public._comm_puede(p uuid) returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(_es_super(p),false)
      or exists (select 1 from reporte_acceso a where a.slug='comisiones' and a.tipo='persona' and a.valor=p::text) $$;

-- ---------- load ----------
create or replace function public.comm_cargar(p_token text, p_mes date, p_archivo text, p_reset boolean, p_lineas jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v uuid:=_tok(p_token); cid bigint; n int;
begin
  if not coalesce(_es_super(v),false) then return jsonb_build_object('error','forbidden'); end if;
  if p_reset then delete from comm_cargas where mes=p_mes; end if;
  select id into cid from comm_cargas where mes=p_mes order by id desc limit 1;
  if cid is null then insert into comm_cargas(mes,archivo,cargado_por) values(p_mes,p_archivo,v) returning id into cid; end if;
  insert into comm_lineas(carga_id,tienda,codigo,vendedor,factura,f_esc,f_ent,f_post,sku,modelo,qty,base,profit,pct,merch_comm,
      ew_ret,ew_comm,spiff,fp_ret,fp_comm,dl_ret,dl_comm,dc_ret,dc_comm,erp_total,pb_amt,pb_comm)
  select cid, x->>'t', x->>'c', x->>'n', x->>'i', nullif(x->>'fe','')::date, nullif(x->>'fd','')::date, nullif(x->>'fp','')::date,
         x->>'s', x->>'m', coalesce((x->>'q')::numeric,0), coalesce((x->>'b')::numeric,0), coalesce((x->>'pr')::numeric,0),
         coalesce((x->>'pc')::numeric,0), coalesce((x->>'mc')::numeric,0),
         coalesce((x->>'er')::numeric,0), coalesce((x->>'ec')::numeric,0), coalesce((x->>'sp')::numeric,0),
         coalesce((x->>'fr')::numeric,0), coalesce((x->>'fc')::numeric,0),
         coalesce((x->>'dr')::numeric,0), coalesce((x->>'dc')::numeric,0),
         coalesce((x->>'cr')::numeric,0), coalesce((x->>'cc')::numeric,0),
         coalesce((x->>'tc')::numeric,0), coalesce((x->>'pa')::numeric,0), coalesce((x->>'pm')::numeric,0)
  from jsonb_array_elements(p_lineas) x;
  get diagnostics n = row_count;
  update comm_cargas c set lineas=s.n, base_total=s.b, erp_total=s.e
    from (select count(*) n, sum(base) b, sum(erp_total) e from comm_lineas where carga_id=cid) s where c.id=cid;
  return jsonb_build_object('ok',true,'n',n,'carga',cid);
end $$;

-- learn category rate per SKU from lines where Infinity already applied a merchandise % (qualified sellers)
create or replace function public.comm_aprender(p_token text, p_mes date) returns jsonb language plpgsql security definer set search_path=public as $$
declare v uuid:=_tok(p_token); n int;
begin
  if not coalesce(_es_super(v),false) then return jsonb_build_object('error','forbidden'); end if;
  insert into comm_sku_rate(sku,rate,mes)
  select l.sku, mode() within group (order by l.pct), p_mes
    from comm_lineas l join comm_cargas c on c.id=l.carga_id
   where c.mes=p_mes and l.pct>0 and coalesce(l.sku,'')<>''
   group by l.sku
  on conflict (sku) do update set rate=excluded.rate, mes=excluded.mes;
  get diagnostics n = row_count;
  return jsonb_build_object('ok',true,'skus',n);
end $$;

-- ---------- settings ----------
create or replace function public.comm_cfg_set(p_token text, p_k text, p_v text) returns jsonb language plpgsql security definer set search_path=public as $$
declare v uuid:=_tok(p_token);
begin
  if not coalesce(_es_super(v),false) then return jsonb_build_object('error','forbidden'); end if;
  if not exists (select 1 from comm_cfg where k=p_k) then return jsonb_build_object('error','unknown'); end if;
  if p_v !~ '^-?[0-9]+(\.[0-9]+)?$' then return jsonb_build_object('error','invalid'); end if;
  update comm_cfg set v=p_v where k=p_k;
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.comm_meta_set(p_token text, p_mes date, p_tienda text, p_meta numeric, p_estado text default 'draft') returns jsonb language plpgsql security definer set search_path=public as $$
declare v uuid:=_tok(p_token);
begin
  if not coalesce(_es_super(v),false) then return jsonb_build_object('error','forbidden'); end if;
  if p_tienda not in ('EU','CN','RR') or p_estado not in ('draft','approved') then return jsonb_build_object('error','invalid'); end if;
  if p_meta is null or p_meta<=0 then delete from comm_meta where mes=p_mes and tienda=p_tienda;
  else insert into comm_meta(mes,tienda,meta,estado) values(date_trunc('month',p_mes)::date,p_tienda,p_meta,p_estado)
       on conflict (mes,tienda) do update set meta=excluded.meta, estado=excluded.estado; end if;
  return jsonb_build_object('ok',true);
end $$;

create or replace function public.comm_fte_set(p_token text, p_mes date, p_codigo text, p_fte numeric, p_nota text default null) returns jsonb language plpgsql security definer set search_path=public as $$
declare v uuid:=_tok(p_token);
begin
  if not coalesce(_es_super(v),false) then return jsonb_build_object('error','forbidden'); end if;
  if p_fte is null or p_fte>=1 then delete from comm_fte where mes=p_mes and codigo=p_codigo;
  elsif p_fte<0 then return jsonb_build_object('error','invalid');
  else insert into comm_fte(mes,codigo,fte,nota) values(date_trunc('month',p_mes)::date,p_codigo,p_fte,p_nota)
       on conflict (mes,codigo) do update set fte=excluded.fte, nota=excluded.nota; end if;
  return jsonb_build_object('ok',true);
end $$;

-- ---------- calculation ----------
create or replace function public.comm_reporte(p_token text, p_mes date default null) returns jsonb language plpgsql security definer set search_path=public as $$
declare v uuid:=_tok(p_token); m date; cid bigint; cf jsonb; filas jsonb; meses jsonb; car jsonb;
  thr numeric; mb numeric; wh numeric; wl numeric; sv numeric; pbr numeric;
  t1 numeric; t2 numeric; t3 numeric; r1 numeric; r2 numeric; r3 numeric; cp numeric;
begin
  if not _comm_puede(v) then return jsonb_build_object('error','forbidden'); end if;
  select coalesce(jsonb_object_agg(c0.k,c0.v::numeric),'{}') into cf from comm_cfg c0;
  thr:=(cf->>'thr')::numeric; mb:=(cf->>'merch_blend')::numeric; wh:=(cf->>'war_hi')::numeric; wl:=(cf->>'war_lo')::numeric;
  sv:=(cf->>'svc')::numeric; pbr:=(cf->>'pb_rate')::numeric; t1:=(cf->>'t1')::numeric; t2:=(cf->>'t2')::numeric; t3:=(cf->>'t3')::numeric;
  r1:=(cf->>'r1')::numeric; r2:=(cf->>'r2')::numeric; r3:=(cf->>'r3')::numeric; cp:=(cf->>'cap')::numeric;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.mes desc),'[]') into meses from (select mes, max(lineas) lineas from comm_cargas group by mes) x;
  m := coalesce(date_trunc('month',p_mes)::date, (select max(mes) from comm_cargas));
  if m is null then return jsonb_build_object('ok',true,'vacio',true,'cfg',cf,'meses',meses,'super',coalesce(_es_super(v),false)); end if;
  select id into cid from comm_cargas where mes=m order by id desc limit 1;
  if cid is null then return jsonb_build_object('ok',true,'vacio',true,'mes',m,'cfg',cf,'meses',meses,'super',coalesce(_es_super(v),false)); end if;
  select to_jsonb(c) into car from (select id,mes,archivo,lineas,base_total,erp_total,cargado_en from comm_cargas where id=cid) c;

  with l as (
    select l.tienda, l.codigo, max(l.vendedor) vendedor,
           sum(l.base) base, sum(l.profit) profit,
           sum(l.profit * case when l.pct>0 then l.pct else coalesce(r.rate, mb) end / 100.0) pot_merch,
           sum(case when l.pct>0 or r.rate is not null or l.profit=0 then 0 else l.profit end) profit_est,
           sum(l.ew_ret+l.fp_ret+l.dc_ret) war, sum(l.dl_ret) dl, sum(l.spiff) spiff,
           sum(l.pb_amt) pb_amt, sum(l.pb_comm) pb_erp, sum(l.erp_total) erp
      from comm_lineas l left join comm_sku_rate r on r.sku=l.sku
     where l.carga_id=cid group by 1,2),
  k as (
    select l.*, coalesce(me.meta,0) * coalesce(f.fte,1) meta, coalesce(f.fte,1) fte, me.estado meta_estado
      from l left join comm_meta me on me.mes=m and me.tienda=l.tienda
             left join comm_fte f on f.mes=m and f.codigo=l.codigo),
  q as (
    select k.*, (base>=thr) qo, case when meta>0 then base>=meta else base>=thr end qn,
           case when meta>0 then base/meta else null end att
      from k),
  c as (
    select q.*,
      case when qo then pot_merch else 0 end merch_o,
      war*(case when qo then wh else wl end)/100.0 war_o, dl*sv/100.0 dl_o,
      case when qn then pot_merch else 0 end merch_n,
      war*(case when qn then wh else wl end)/100.0 war_n, dl*sv/100.0 dl_n,
      case when meta>0 and base>t1*meta then least(cp,
           r1/100.0*(least(base,t2*meta)-t1*meta)
         + r2/100.0*greatest(least(base,t3*meta)-t2*meta,0)
         + r3/100.0*greatest(base-t3*meta,0)) else 0 end bonus
      from q)
  select coalesce(jsonb_agg(jsonb_build_object(
      't',tienda,'c',codigo,'n',vendedor,'base',round(base,2),'profit',round(profit,2),'meta',round(meta,2),'fte',fte,'ms',meta_estado,
      'att',case when att is null then null else round(att,4) end,'qo',qo,'qn',qn,
      'merch_o',round(merch_o,2),'war_o',round(war_o,2),'dl',round(dl_o,2),'spiff',round(spiff,2),
      'tot_o',round(merch_o+war_o+dl_o+spiff,2),'erp',round(erp,2),'diff',round(merch_o+war_o+dl_o+spiff-erp,2),
      'merch_n',round(merch_n,2),'war_n',round(war_n,2),'bonus',round(bonus,2),
      'tot_n',round(merch_n+war_n+dl_n+spiff+bonus,2),
      'pb_amt',round(pb_amt,2),'pb_erp',round(pb_erp,2),'pb_n',round(pb_amt*pbr/100.0,2),
      'est',round(profit_est,2)) order by base desc),'[]')
    into filas from c;

  return jsonb_build_object('ok',true,'mes',m,'cfg',cf,'carga',car,'filas',filas,'meses',meses,
    'metas',(select coalesce(jsonb_agg(jsonb_build_object('t',tienda,'m',meta,'e',estado)),'[]') from comm_meta where mes=m),
    'ftes',(select coalesce(jsonb_agg(jsonb_build_object('c',codigo,'f',fte,'n',nota)),'[]') from comm_fte where mes=m),
    'super',coalesce(_es_super(v),false));
end $$;

do $$ declare r record; begin
  for r in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname in ('comm_cargar','comm_aprender','comm_cfg_set','comm_meta_set','comm_fte_set','comm_reporte') loop
    execute 'revoke all on function '||r.s||' from public';
    execute 'grant execute on function '||r.s||' to anon, authenticated';
  end loop;
  revoke all on function public._comm_puede(uuid) from public, anon, authenticated;
end $$;

-- 2027 goals per full-time seller (draft; from the goals simulator, delivered basis)
insert into public.comm_meta(mes,tienda,meta) values
('2027-01-01','CN',43000),
('2027-02-01','CN',74800),
('2027-03-01','CN',75800),
('2027-04-01','CN',69500),
('2027-05-01','CN',80700),
('2027-06-01','CN',53800),
('2027-07-01','CN',81700),
('2027-08-01','CN',45000),
('2027-09-01','CN',72400),
('2027-10-01','CN',74800),
('2027-11-01','CN',84400),
('2027-12-01','CN',50100),
('2027-01-01','EU',60600),
('2027-02-01','EU',58200),
('2027-03-01','EU',68000),
('2027-04-01','EU',79200),
('2027-05-01','EU',78300),
('2027-06-01','EU',67700),
('2027-07-01','EU',65800),
('2027-08-01','EU',67200),
('2027-09-01','EU',69100),
('2027-10-01','EU',69000),
('2027-11-01','EU',79800),
('2027-12-01','EU',69200),
('2027-01-01','RR',43100),
('2027-02-01','RR',29400),
('2027-03-01','RR',44200),
('2027-04-01','RR',41000),
('2027-05-01','RR',42100),
('2027-06-01','RR',41500),
('2027-07-01','RR',39200),
('2027-08-01','RR',35600),
('2027-09-01','RR',38700),
('2027-10-01','RR',38200),
('2027-11-01','RR',34200),
('2027-12-01','RR',41200)
on conflict (mes,tienda) do nothing;

insert into public.reportes(slug,url,icono,orden,activo,titulo_en,titulo_es,desc_en,desc_es)
select 'comisiones','comisiones.html','💵',14,true,'Commissions (calculator)','Comisiones (calculadora)',
  'Monthly seller commissions calculated from the Infinity commission report: today''s rules, checked against Infinity, and the 2027 goal-based scheme with tier bonus.',
  'Comisiones mensuales por vendedor calculadas con el reporte de comisiones de Infinity: reglas de hoy, cuadradas contra Infinity, y el esquema 2027 con metas y bono por tiers.'
where not exists (select 1 from public.reportes where slug='comisiones');

-- See migration commissions_failsafe (applied): comm_prefix_rate, comm_cargas.completa, atomic load (comm_cargar/comm_aprender with p_esperadas), comm_reporte uses SKU -> 3-digit prefix -> blended rate.

-- 2026-12-22: _m27_dias() switched from vsal_dia (written) to deliv_vend_dia_v (delivered, EU/CN/RR); EC stays on vsal_dia (no delivered series).
-- 2026-12-22: _m27_dias() delivered series now separates e-commerce: delivered rows of seller codes that vsal_dia classes as tienda2='EC' are counted as store EC.
