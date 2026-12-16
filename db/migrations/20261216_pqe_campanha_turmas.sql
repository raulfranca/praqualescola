-- Pra Qual Escola — turmas oferecidas na atribuição de classes.
-- Plano: ref/planos/2026-12-16-atribuicao-turmas.md · Desenho: ref/specs/2026-12-16-atribuicao-turmas-design.md
--
-- Na remoção, cada escola tem só um número de vagas. Na atribuição, a campanha diz também QUAIS turmas são
-- oferecidas: lista de {"ano","letra","periodo","tipo"} por escola, com
--   ano     ∈ bercario | infantil1 | infantil2 | pre1 | pre2 | ano1..ano5   (chaves do app)
--   periodo ∈ manha | tarde
--   tipo    ∈ sede (quem escolhe fixa sede na escola) | desc (substituição em sala de titular afastado)
-- `vagas` continua sendo o número (= quantidade de turmas), então quem só lê `vagas` segue igual.
-- Campanha de remoção: `turmas` nulo.

alter table praqualescola.campanha_vagas add column if not exists turmas jsonb;

-- Mesma função de 20261111_pqe_campanhas.sql, com `turmas` (só as escolas que têm). `create or replace`
-- mantém os grants.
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
