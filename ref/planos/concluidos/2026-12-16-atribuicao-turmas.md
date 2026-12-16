---
status: concluido
revezamento: aguardando_usuario
criado: 2026-12-16
demanda: Campanha de atribuição mostrando quais turmas (Sede/DESC) cada escola oferece, no lugar do número de vagas
---

# Plano — Atribuição com turmas (Sede e DESC)

> **Demanda original:** inserir uma campanha de atribuição. Diferente da remoção (só "quantas vagas"), ela mostra
> **quais turmas** são oferecidas, cada uma **Sede** (quem escolhe fixa sede na escola) ou **DESC** (docente efetivo
> sem classe: substituição em sala de titular afastado). Sem diferença funcional; a Sede precisa de destaque visual.
> Primeira etapa: artboards com 3 opções elegantes, claras, sem poluir e sem esconder informação atrás de cliques.
> Modal: ano + letra + período. Rótulos sempre os do app. "Integral" não aparece. Marcador do mapa não muda (número
> de vagas). Filtro por ano: **fora deste plano**. Atribuição de Sede e DESC acontece hoje; a campanha **fecha às 18h
> de 16/12/2026** — urgência.
>
> **Contexto investigado:** desenho aprovado em `ref/specs/2026-12-16-atribuicao-turmas-design.md` (abordagem A:
> coluna `turmas jsonb` em `praqualescola.campanha_vagas`; `vagas` = nº de turmas, então mapa, filtro "Só escolas
> com vagas", ordenação, Favoritos e aviso de abertura seguem iguais). Campanha hoje: migration
> `db/migrations/20261111_pqe_campanhas.sql` (`pqe_campanha_no_ar()`), API `api/campanha.ts` + `api/_lib/campanhas.ts`,
> espelho no app `src/lib/campanha.ts` (`lerCampanha`, `aplicarVagas`), `src/hooks/useSchoolsData.ts`. Telas com
> vagas: `SchoolDetailModal.tsx` (seção da campanha, ~l.85), `SchoolListCard.tsx` (~l.52), `PrioritiesList.tsx`,
> `CampaignBanner.tsx`. Etiquetas de nível: `src/lib/schoolTags.ts` (cores `nivel-creche|pre|fundamental`). Carga:
> `db/campanhas/README.md`; casamento nome→INEP pelo CSV anterior `db/campanhas/2026-11-19-remocao-2027-3a-fase.csv`.
> Fonte de Sede: `G:\Meu Drive\dados-sme\2026-2027\Ata Fixação Sede 3ª Fase 16-12-26.pdf` (2 páginas, 26 turmas,
> 15 escolas; colunas Escola, Período Manhã/Tarde, Turma "1ª ETAPA PRÉ D" / "3º ANO C" / "BERÇÁRIO A - Integral").
> Lista de DESC: o usuário vai providenciar. Banco: Supabase "Dados" pelo MCP; o agente aplica migrations.

## ▶ Ponto de retomada

- **Atualizado:** 2026-12-16 — Etapa 3 concluída
- **Etapa 4 — Carga de DESC** (`opus`) — não iniciada
- **Próxima ação:** com a lista de DESC em mãos, extrair turmas, regravar Sede + DESC por escola em `atribuicao-2027`
  e atualizar `db/campanhas/2026-12-16-atribuicao-2027.{csv,sql}`
- **Tocados e não verificados:** nenhum
- **Em execução:** nenhum subagente
- **Esperando o usuário:** lista de DESC (Etapa 4). A Etapa 5 (publicar e ligar) já pode ser feita pelo usuário.

## Progresso

- [x] 1. Artboards: 3 opções de turmas — `opus` · ⛔ portão: usuário escolhe a opção
- [x] 2. Banco: coluna `turmas`, função e carga de Sede (desligada) — `opus` *(paralelo com 1)*
- [x] 3. App: turmas no detalhe e no cartão da lista (opção escolhida) + testes — `opus` *(depende de 1 e 2)*
- [x] ~~4. Carga de DESC~~ — cancelada: DESC vira campanha própria, só carga de dados (ver Diário)
- [x] 5. Publicar e ligar — usuário *(depende de 3)* · ⛔ portão: publicar (`git-deploy`) e ligar no `/admin`

## Etapas

### Etapa 1 — Artboards: 3 opções de turmas

**Executor:** `opus` · **Depende de:** — · **Paralelo com:** 2 · **Portão:** usuário escolhe a opção

**Objetivo:** canvas com 3 propostas de como mostrar as turmas oferecidas, com Sede destacada de DESC.

**Especificação:**

- **Contexto:** a interface mostrava só "N vagas" por escola. Agora mostra quais turmas (rótulos do app: Berçário,
  Inf. 1, Inf. 2, Pré 1, Pré 2, 1º ano…5º ano, com as cores de nível). Sede e DESC só diferem no visual; Sede em
  destaque. Máx. 4 turmas por escola na ata de Sede.
- **Ler:** `design-system/README.md`, `design-system/tokens.css`, `src/components/SchoolListCard.tsx`,
  `src/components/SchoolDetailModal.tsx`, `src/lib/schoolTags.ts`.
- **Fazer:** skill `mock-canvas` (com `frontend-design` ancorada no design system). Cada opção mostra: (a) cartão da
  lista com 1, 2 e 4 turmas, misturando Sede e DESC (DESC fictícia, só para o mock); (b) detalhe da escola com
  ano + letra + período. Dados reais da ata.
- **Não fazer:** código do app; mudanças no marcador do mapa; filtro por ano; "Integral" na tela.

**Critérios de aceite:**

- [ ] **Comportamento:** canvas publicado com 3 opções, cada uma com cartão (1/2/4 turmas) e detalhe; Sede
  distinguível de DESC sem depender só de cor.
- [ ] **Portão:** escolha do usuário registrada no Diário.

---

### Etapa 2 — Banco: coluna `turmas`, função e carga de Sede

**Executor:** `opus` · **Depende de:** — · **Paralelo com:** 1 · **Portão:** —

**Objetivo:** campanha `atribuicao-2027` no banco, desligada, com as 26 turmas de Sede, e `pqe_campanha_no_ar()`
devolvendo `turmas`.

**Especificação:**

- **Ler:** `db/migrations/20261111_pqe_campanhas.sql`, `db/campanhas/README.md`,
  `db/campanhas/2026-11-19-remocao-2027-3a-fase.{csv,sql}`.
- **Alterar/criar:** `db/migrations/20261216_pqe_campanha_turmas.sql`; `db/campanhas/2026-12-16-atribuicao-2027.{csv,sql}`;
  copiar o PDF para `ref/documentos/2026/`.
- **Fazer:**
  1. Migration: `alter table praqualescola.campanha_vagas add column if not exists turmas jsonb;` e recriar
     `pqe_campanha_no_ar()` acrescentando `'turmas'`: `jsonb_object_agg(codigo_inep, turmas)` das linhas com
     `turmas is not null` (ou `'{}'`). Mesmos `security definer`/`search_path`/grants da original.
  2. Turma = `{"ano","letra","periodo","tipo"}`: `ano` ∈ `bercario|infantil1|infantil2|pre1|pre2|ano1..ano5`
     ("BERÇÁRIO"→bercario, "INFANTIL I/II"→infantil1/2, "1ª/2ª ETAPA PRÉ"→pre1/2, "Nº ANO"/"N° ANO"→anoN);
     `periodo` ∈ `manha|tarde`; `tipo` = `sede`. "- Integral" descartado. Ordem: ano, depois letra.
  3. Casar nomes pelo CSV de 19/11 (ex.: "Lessa CMEI" → `Francisco Lessa Júnior, Dr. CMEI`); dúvida → usuário.
  4. Carga: campanha `atribuicao-2027`, nome "Atribuição de classes 2027", início `now()`, fim
     `2026-12-16 18:00:00-03`, **desligada**; uma linha por escola com `vagas` = nº de turmas e `turmas` = lista.
     Sem `delete`; `on conflict` atualiza `vagas`, `turmas`, `nome_na_fonte`.
  5. Aplicar migration e carga pelo MCP do Supabase "Dados".
- **Não fazer:** ligar a campanha; mexer no app.

**Critérios de aceite:**

- [ ] **Comportamento:** `select count(*), sum(vagas), sum(jsonb_array_length(turmas)) from praqualescola.campanha_vagas
  where campanha='atribuicao-2027'` → 15, 26, 26; nenhum INEP sem par em `dados_gerais.escolas`.
- [ ] **Comportamento:** com a campanha ligada só dentro de uma transação revertida (ou lendo a função por SQL
  equivalente), o JSON tem `turmas` com 15 chaves.
- [ ] **Escopo:** só arquivos de `db/` e `ref/documentos/`.

---

### Etapa 3 — App: turmas no detalhe e no cartão da lista

**Executor:** `opus` · **Depende de:** 1, 2 · **Paralelo com:** — · **Portão:** —

**Objetivo:** com campanha de atribuição no ar, detalhe e cartão mostram as turmas na opção escolhida.

**Especificação:**

- **Alterar:** `api/_lib/campanhas.ts` e `src/lib/campanha.ts` (`turmas?: Record<string, Turma[]>`; tipo `Turma`);
  `aplicarVagas` põe `turmas` em `School` (`src/types/school.ts`); rótulo do ano num helper junto de `schoolTags.ts`;
  `SchoolDetailModal.tsx` e `SchoolListCard.tsx` conforme a opção da Etapa 1; `e2e/fixtures/campanha.ts`
  (campanha de atribuição de exemplo); spec e2e nova `@atribuicao`.
- **Opção escolhida: C · Tabela compacta** (canvas https://claude.ai/artifact/34U6mdH1eRyh1xRz56mBsW, artboard
  `OpcaoC`). Cartão: abaixo do nome da campanha, painel Céu (`bg-secondary`, raio 8px, padding 4px 10px) com uma linha
  por turma em grid `16px 1fr 84px 44px`: ponto 8px na cor `--nivel-*` (creche/pré/fundamental pela chave do ano),
  "Pré 1 G" (Sede 600 + `text-foreground`; DESC 500 + `text-muted-foreground`), ícone Sun (manhã) / Sunset (tarde) +
  "manhã"/"tarde", selo à direita: SEDE (`bg-primary` branco, Work Sans 10.4px 600, raio 4px) ou DESC (texto
  `text-faint`, sem fundo). Sede primeiro, depois ano e letra. Detalhe: mesma tabela maior (linhas 36px, 13px) com
  cabeçalho TURMA / PERÍODO / TIPO. ~~Legenda Sede/DESC abaixo~~ — removida pelo usuário no artboard.
- **Pedido do usuário:** durante a atribuição (campanha com `turmas`), **some o mostrador de salas** (etiquetas de
  nível) do cartão da lista e a seção "Salas" do detalhe — em todas as escolas, para não confundir com as vagas.
  A distância e o tempo ficam. Na remoção e sem campanha, tudo como hoje.
- **Fazer:** sem `turmas` (remoção), tudo como hoje. Com `turmas`, a escola sem turma aparece "Sem vagas" (cinza).
  Invocar `frontend-design` com `design-system/README.md`.
- **Não fazer:** marcador do mapa, filtros, `/admin`.

**Cenários de interface** — tag `@atribuicao`:

1. Professor, com atribuição no ar, abre a lista → o cartão de uma escola mostra as turmas ("Pré 1 G", "tarde",
   selo SEDE/DESC) e não mostra as etiquetas de salas.
2. Professor abre o detalhe de uma escola com turmas → vê ano, letra, período e tipo de cada turma; não há seção "Salas".
3. Com campanha de remoção (sem turmas) → lista e detalhe mostram "N vagas" e as salas como antes.

**Critérios de aceite:**

- [x] **Comportamento:** teste unitário de `aplicarVagas` com `turmas`; rótulos `pre1`→"Pré 1", `ano3`→"3º ano".
- [x] **Portão:** `node .claude/scripts/portao.mjs --e2e atribuicao` e `--e2e campanha` verdes.
- [x] **Escopo:** sem mudança no marcador do mapa nem nos filtros.

---

### Etapa 4 — Carga de DESC

**Executor:** `opus` · **Depende de:** 2 · **Portão:** usuário entrega a lista de DESC

**Objetivo:** turmas DESC na mesma campanha `atribuicao-2027`, com `tipo: desc`.

**Especificação:** mesmo procedimento da Etapa 2 com o documento de DESC; regravar a lista **completa** (Sede + DESC)
das escolas que têm as duas; `vagas` = total. Atualizar o `.csv`/`.sql` em `db/campanhas/`.

**Critérios de aceite:**

- [ ] **Comportamento:** contagens no banco batem com o documento (turmas DESC, escolas, total).

---

### Etapa 5 — Publicar e ligar

**Executor:** usuário · **Depende de:** 3 · **Portão:** publicar e ligar

**Objetivo:** app publicado (`git-deploy`) e campanha ligada no `/admin`; `select public.pqe_campanha_no_ar() ->> 'id'`
devolve `atribuicao-2027`.

## Encerramento do plano

- [x] Portão de fim de plano: `node .claude/scripts/portao.mjs --final` (1 falha anterior ao plano, ver Diário)
- [x] `CHANGELOG.md` — entrada única da feature em `[Unreleased]`, para leitor não técnico
- [x] `ref/DOC.md` / `ref/PRD.md` — coluna `turmas`, turmas no detalhe/lista (PRD 3.7/3.8), carga de atribuição no README
- [x] `.github/maintenance.yml` — nada com prazo
- [x] Frontmatter → `status: concluido`; `git mv` deste arquivo para `ref/planos/concluidos/`

## Diário de execução

<!-- HISTÓRICO: uma entrada por etapa, no máximo 10 linhas. Nunca apague entradas anteriores. -->

### 2026-12-16 — Encerramento

- **Decisão do usuário:** a atribuição de Sede praticamente acabou; Sede e DESC passam a ser **campanhas separadas**.
  A Etapa 4 foi cancelada: a DESC será uma campanha nova, só carga de dados, sem plano.
- **Etapa 5:** app publicado pelo usuário (2.8.1).
- **Feito no encerramento:** seção "Atribuição: campanha com turmas" em `db/campanhas/README.md` (formato de `turmas`,
  CSV, conferência). Nada com prazo para `.github/maintenance.yml`.
- **Portão `--final`:** lint, tipos, testes e build verdes; e2e 71/72. A falha (`navegacao.spec.ts` › "a barra deixa
  livre a faixa de baixo, onde fica o logo do Google": 12px, esperado ≥ 26) **já existia** antes do plano —
  reproduzida no commit `d616b16` (2.4.0) numa worktree. Fora do escopo; sugerida sessão própria.

### 2026-12-16 — Etapa 3 (`opus`)

- **Feito:** tipo `Turma` + `School.turmas`; `TabelaTurmas` (opção C) no cartão da lista e no detalhe; na atribuição
  somem as etiquetas de salas do cartão e a seção "Salas" do detalhe; helpers `rotuloAno`/`nivelDoAno`/`ordenarTurmas`.
- **Verificação:** portão verde; `--e2e atribuicao` (3 cenários) e `--e2e campanha` verdes; capturas conferidas.
- **Desvios:** legenda Sede/DESC removida a pedido do usuário. Depois, a pedido, o cartão de Favoritos (`PrioritiesList`)
  também esconde as etiquetas de salas na atribuição (coberto no e2e do detalhe). Usuário decidiu publicar só com
  Sede (Etapa 5 antes da 4); DESC entra depois na mesma campanha. Após a 2.5.0, a pedido: etiqueta "N vagas" sai da
  lista e do detalhe na atribuição; Favoritos mostra a `TabelaTurmas` no lugar dela (colunas compactas para caber no celular).
- **Arquivos:** `src/components/TabelaTurmas.tsx`, `SchoolListCard.tsx`, `SchoolDetailModal.tsx`, `src/lib/{campanha,schoolTags}.ts`,
  `src/types/school.ts`, `api/_lib/campanhas.ts`, `e2e/atribuicao.spec.ts`, `e2e/fixtures/campanha.ts`.

### 2026-12-16 — Etapa 2 (`opus`)

- **Feito:** coluna `campanha_vagas.turmas` + `pqe_campanha_no_ar()` com `turmas` (migration aplicada no Supabase "Dados");
  carga `atribuicao-2027` ("Atribuição de classes 2027", fim 16/12 18h, desligada): 15 escolas, 26 turmas, todas Sede.
- **Arquivos:** `db/migrations/20261216_pqe_campanha_turmas.sql`, `db/campanhas/2026-12-16-atribuicao-2027.{csv,sql}`,
  `ref/documentos/2026/Ata Fixação Sede 3ª Fase 16-12-26.pdf`.
- **Desvios:** a ata tem 15 escolas (não 20); só as escolas com turma entram na carga (as demais = sem vaga). CSV com uma
  linha por turma. Extrator e gerador ficaram no scratchpad (não versionados). Portão não rodado: só `db/`.
- **Pendências:** DESC (Etapa 4) regrava a lista completa de cada escola.

### 2026-12-16 — Etapa 1 (`opus`)

- **Feito:** canvas com 3 opções (A sólido/tracejado, B duas faixas, C tabela compacta), dados reais de Sede.
- **Escolha do usuário:** **C**. Ajuste pedido: durante a atribuição, esconder as etiquetas de salas no cartão e a
  seção "Salas" no detalhe (artboard C atualizado). Especificação da Etapa 3 reescrita com isso.
- **Arquivos:** nenhum no repositório (mock vive no canvas).
- **Desvios:** nenhum.

