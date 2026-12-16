-- Pra Qual Escola — turmas atribuídas ao vivo (atribuição DESC de 16/12/2026).
-- Plano: ref/planos/2026-12-16-turmas-atribuidas-ao-vivo.md
--
-- Um Apps Script na conta do dono lê a planilha da Secretaria (só leitura) e manda o retrato dela para
-- `pqe_campanha_sincronizar`: uma linha por turma, com escola, ano, letra, período e se já tem professor
-- (nunca o nome nem a matrícula). A função marca `atribuida` em cada turma da campanha, recalcula `vagas` como
-- o número de turmas livres (marcador, filtro e ordenação passam a contar só as livres) e grava a hora.
-- Porta protegida por senha: só o hash fica no banco, em `campanha_sincronia`, uma linha por campanha que aceita
-- sincronização. Campanha sem linha ali, ou já encerrada, recusa.

alter table praqualescola.campanhas add column if not exists sincronizada_em timestamptz;

create table if not exists praqualescola.campanha_sincronia (
  campanha   text primary key references praqualescola.campanhas (id) on delete cascade,
  senha_hash text not null  -- sha256 em hexadecimal
);
alter table praqualescola.campanha_sincronia enable row level security;
revoke all on praqualescola.campanha_sincronia from public, anon, authenticated;

-- Nome de escola comparável: sem sufixo entre parênteses ("Caic CMEI (Jonas)"), sem "- Integral", sem acento,
-- minúsculo e com espaços simples.
create or replace function praqualescola.pqe_nome_comparavel(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(regexp_replace(
           translate(
             lower(regexp_replace(regexp_replace(coalesce(p, ''), '\s*-\s*integral\s*$', '', 'i'), '\s*\([^)]*\)\s*$', '')),
             'áàâãäéèêëíìîïóòôõöúùûüçñªº',
             'aaaaaeeeeiiiiooooouuuucnao'),
           '\s+', ' ', 'g'));
$$;

-- Cada linha do retrato casada com (escola, ano, letra, período) de uma turma da campanha; sem par → INEP nulo.
create or replace function praqualescola.pqe_linhas_casadas(p_campanha text, p_linhas jsonb)
returns table (ordem bigint, linha jsonb, codigo_inep text, atribuida boolean)
language sql
stable
set search_path = ''
as $$
  select l.ordem,
         l.linha,
         v.codigo_inep,
         (l.linha ->> 'atribuida')::boolean is true
    from jsonb_array_elements(p_linhas) with ordinality as l (linha, ordem)
    left join praqualescola.campanha_vagas v
      on v.campanha = p_campanha
     and praqualescola.pqe_nome_comparavel(v.nome_na_fonte) = praqualescola.pqe_nome_comparavel(l.linha ->> 'escola')
     and exists (
           select 1 from jsonb_array_elements(v.turmas) t
            where t ->> 'ano' = l.linha ->> 'ano'
              and upper(t ->> 'letra') = upper(l.linha ->> 'letra')
              and t ->> 'periodo' = l.linha ->> 'periodo');
$$;

create or replace function public.pqe_campanha_sincronizar(p_campanha text, p_senha text, p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fim        timestamptz;
  v_hash       text;
  v_linhas     int;
  v_casadas    int;
  v_sem_par    jsonb;
begin
  select c.fim, s.senha_hash into v_fim, v_hash
    from praqualescola.campanhas c
    join praqualescola.campanha_sincronia s on s.campanha = c.id
   where c.id = p_campanha;

  if v_hash is null or v_hash <> encode(sha256(convert_to(coalesce(p_senha, ''), 'UTF8')), 'hex') then
    raise exception 'Sincronização recusada.';
  end if;
  if now() > v_fim then
    raise exception 'encerrada';
  end if;
  if jsonb_typeof(p_linhas) <> 'array' then
    raise exception 'Linhas inválidas.';
  end if;

  select count(*), count(codigo_inep),
         coalesce(jsonb_agg(linha order by ordem) filter (where codigo_inep is null), '[]'::jsonb)
    into v_linhas, v_casadas, v_sem_par
    from praqualescola.pqe_linhas_casadas(p_campanha, p_linhas);

  -- Reescreve as turmas de cada escola da campanha com `atribuida` e recalcula as vagas (turmas livres).
  update praqualescola.campanha_vagas v
     set turmas = n.turmas,
         vagas  = n.livres
    from (
      select v2.codigo_inep,
             jsonb_agg(t || jsonb_build_object('atribuida', a.atribuida) order by o) as turmas,
             count(*) filter (where not a.atribuida) as livres
        from praqualescola.campanha_vagas v2
        cross join lateral jsonb_array_elements(v2.turmas) with ordinality as x (t, o)
        cross join lateral (
          select exists (
                   select 1 from praqualescola.pqe_linhas_casadas(p_campanha, p_linhas) l
                    where l.codigo_inep = v2.codigo_inep
                      and l.atribuida
                      and l.linha ->> 'ano' = t ->> 'ano'
                      and upper(l.linha ->> 'letra') = upper(t ->> 'letra')
                      and l.linha ->> 'periodo' = t ->> 'periodo') as atribuida
        ) a
       where v2.campanha = p_campanha and v2.turmas is not null
       group by v2.codigo_inep
    ) n
   where v.campanha = p_campanha and v.codigo_inep = n.codigo_inep;

  update praqualescola.campanhas set sincronizada_em = now() where id = p_campanha;

  return jsonb_build_object(
    'linhas',     v_linhas,
    'casadas',    v_casadas,
    'atribuidas', (select count(*) from praqualescola.pqe_linhas_casadas(p_campanha, p_linhas) where atribuida and codigo_inep is not null),
    'livres',     (select coalesce(sum(vagas), 0) from praqualescola.campanha_vagas where campanha = p_campanha),
    'sem_par',    v_sem_par
  );
end;
$$;

-- A senha é a proteção: a chave publicável (anon) pode chamar.
revoke execute on function public.pqe_campanha_sincronizar(text, text, jsonb) from public, authenticated;
grant execute on function public.pqe_campanha_sincronizar(text, text, jsonb) to anon, service_role;
revoke execute on function praqualescola.pqe_nome_comparavel(text), praqualescola.pqe_linhas_casadas(text, jsonb)
  from public, anon, authenticated;

-- Mesma função de 20261216_pqe_campanha_turmas.sql, com `sincronizada_em`. `create or replace` mantém os grants.
create or replace function public.pqe_campanha_no_ar()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id',               c.id,
    'nome',             c.nome,
    'descricao',        c.descricao,
    'inicio',           c.inicio,
    'fim',              c.fim,
    'fonte',            c.fonte,
    'sincronizada_em',  c.sincronizada_em,
    'vagas',            coalesce(
                          (select jsonb_object_agg(v.codigo_inep, v.vagas)
                             from praqualescola.campanha_vagas v
                            where v.campanha = c.id and v.vagas > 0),
                          '{}'::jsonb),
    'turmas',           coalesce(
                          (select jsonb_object_agg(v.codigo_inep, v.turmas)
                             from praqualescola.campanha_vagas v
                            where v.campanha = c.id and v.turmas is not null),
                          '{}'::jsonb),
    'escolas_com_vaga', (select count(*) from praqualescola.campanha_vagas v
                          where v.campanha = c.id and v.vagas > 0),
    'total_vagas',      (select coalesce(sum(v.vagas), 0) from praqualescola.campanha_vagas v
                          where v.campanha = c.id and v.vagas > 0)
  )
  from praqualescola.campanhas c
  where c.ligada
    and not c.arquivada
    and now() between c.inicio and c.fim
  order by c.inicio, c.id
  limit 1;
$$;
