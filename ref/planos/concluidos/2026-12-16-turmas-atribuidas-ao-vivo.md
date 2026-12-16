---
status: concluido
revezamento: aguardando_usuario
criado: 2026-12-16
demanda: Turmas DESC já atribuídas aparecem riscadas no app, lidas ao vivo da planilha da Secretaria por um Apps Script
---

# Plano — Turmas atribuídas ao vivo (DESC)

> **Demanda original:** durante a atribuição de classes de hoje (16/12/2026, campanha `atribuicao-desc-2027`, vai
> até 19h), a Secretaria preenche a planilha "Atribuição - Substituição DESC 2027" (Google Sheets
> `1P9ms9xpmcvO91Z_HjLtVwFBvIE2Qe__jhEfTrNXfnGc`, aba Página1) com o professor que escolheu cada turma. O app deve
> ler essa planilha em tempo real e mostrar riscadas as turmas já atribuídas. **Prazo: hoje.** Atalho provisório,
> mas sem expor nome de professor.
>
> **Contexto investigado:**
> - **Planilha:** privada (conectores e download público recusam). A conta do usuário que a abre no Chrome tem
>   **edição**. Colunas: `Escola`, `Período` (Manhã/Tarde), `Turma` ("2ª ETAPA PRÉ A", "1ª ETAPA PRÉ C", "4º ANO B",
>   "BERÇÁRIO A - Integral", "INFANTIL I A - Integral"…), `Substituição?`, `Matrícula`, `Professor Atribuído`.
>   **Atribuída = `Professor Atribuído` preenchido.** 154 linhas de turma; em 16/12 ~10h, 7 atribuídas. A planilha
>   é editada ao vivo: a escola do CAIC aparece como "Caic CMEI", "Caic CMEI (Jonas)", "Caic CMEI (Aníbal)" — todas
>   são o INEP 35234990 na carga. Leitura pelo Chrome (aba logada do usuário): `fetch('/spreadsheets/d/<id>/gviz/tq?tqx=out:csv&gid=0&headers=1')`
>   numa aba de docs.google.com (sem `headers=1` o gviz funde as 4 primeiras linhas no cabeçalho).
> - **Carga atual:** `db/campanhas/2026-12-16-atribuicao-desc-2027.{csv,sql}` — `praqualescola.campanha_vagas`
>   (campanha, `codigo_inep`, `nome_na_fonte`, `vagas` = nº de turmas, `turmas jsonb` = lista de
>   `{ano, letra, periodo, tipo}`). `nome_na_fonte` = nome da planilha sem "- Integral" e sem o sufixo entre
>   parênteses. Campanha nasce **desligada**; ligar é do usuário (painel `/admin`).
> - **Banco:** Supabase "Dados" (ref `fvyholoabfjjynrycvof`), schema `praqualescola`; migrations em
>   `db/migrations/` aplicadas **pelo agente** via MCP (`apply_migration`, conferir com `execute_sql`).
>   `public.pqe_campanha_no_ar()` (última versão em `db/migrations/20261216_pqe_campanha_turmas.sql`) devolve
>   `vagas` (só > 0) e `turmas` (todas as escolas com turmas). O app lê por `api/campanha.ts` (edge, cache
>   `s-maxage=60, stale-while-revalidate=300`) e `src/contexts/CampaignContext.tsx` (busca **uma vez** por abertura).
> - **App:** `src/lib/campanha.ts` (`aplicarVagas`, `temVaga`, `emAtribuicao`; tipo `CampanhaNoAr`, espelho de
>   `api/_lib/campanhas.ts`); `src/types/school.ts` (`Turma`); `src/components/TabelaTurmas.tsx` usada em
>   `SchoolListCard.tsx` (compacta), `SchoolDetailModal.tsx` (`grande`) e `PrioritiesList.tsx` (compacta, ~200px);
>   filtro "Só com vagas" em `src/pages/Lista.tsx`/`Index.tsx` via `temVaga`; resumo em `src/pages/Favoritos.tsx`
>   (`data-testid="resumo-campanha"`, faixa `bg-info-bg` + coruja). e2e: `e2e/atribuicao.spec.ts` (`@atribuicao`),
>   fixture `e2e/fixtures/campanha.ts` (`CAMPANHA_ATRIBUICAO`).
> - **Decisões com o usuário (16/12):**
>   1. **Caminho:** Apps Script na conta do usuário (fora da planilha da Secretaria: script avulso no Drive, com
>      `SpreadsheetApp.openById`), disparado a cada edição (`onEdit` instalável) e a cada 1 min (reserva). Envia ao
>      Supabase só escola, período, turma e atribuída sim/não — **nunca nome nem matrícula**. Uma função no banco,
>      protegida por senha, marca as turmas. Autorizar o script no Google é do usuário.
>   2. **Visual** (artboard https://claude.ai/artifact/1J2EndBhF2pfj9GHSHsrSz): em **todas** as tabelas de turmas
>      (lista, detalhe, Favoritos) cabeçalho `TURMA · PERÍODO · SITUAÇÃO`; período **só texto** ("manhã"/"tarde",
>      sem ícone); situação = selo verde `LIVRE` (`bg-sucesso-bg text-sucesso-fg`) ou `ATRIBUÍDA` em cinza
>      (`text-faint`), com a linha atribuída riscada (turma e período, `line-through` 1.5px, cor `text-faint`) e a
>      bolinha de nível vazada (só contorno). Em Favoritos, se não couber, o selo encurta para `ATRIB.`.
>      A ordem das turmas não muda ao riscar. Na lista e no detalhe, onde ficava a contagem: "3 de 5 livres"
>      (verde) ou "Nenhuma livre" (cinza). Na Lista, faixa no topo (padrão do resumo de Favoritos): nome do
>      processo, "**147 de 154** ainda livres." e "Atualizado às 10h42". No detalhe, sob a tabela:
>      "Conforme a planilha da Secretaria, atualizado às 10h42".
>   3. **Escola sem turma livre** some no filtro "Só com vagas"; o marcador do mapa e a ordenação por vagas passam a
>      contar só as livres. Feito no banco: `vagas` = nº de turmas livres (o app inteiro segue sem mudar a regra).
>   4. O app rebusca a campanha a cada 1 min com a tela aberta; atraso total aceito: ~2 min.
>   5. **RISCO ZERO À PLANILHA (crítico, exigido pelo usuário):** nada pode modificar ou apagar dados da planilha,
>      por desenho e não por cuidado. (a) O script declara no manifesto `appsscript.json` **só**
>      `https://www.googleapis.com/auth/spreadsheets.readonly` + `script.external_request` + `script.scriptapp`
>      — o Google recusa qualquer escrita; na autorização o usuário vê "ver", não "editar". (b) Script avulso, não
>      vinculado à planilha. (c) Teste reprova o código se contiver método de escrita (`setValue`, `setValues`,
>      `clear`, `delete*`, `insert*`, `appendRow`, `copyTo`, `moveTo`, `sort`, `setFormula`, `getRange(...).set*`…).
>      (d) O agente, no Chrome, só **lê** a planilha por `fetch` do export gviz; nunca clica, digita nem seleciona
>      na aba da planilha. Se o `onEdit` instalável exigir escopo maior que leitura, fica **só o gatilho de 1 min**.
>   6. **Só durante a campanha:** tudo depende de `pqe_campanha_no_ar()`. Desligada/encerrada → app volta ao normal
>      sem mudar código. A função de sincronização recusa campanha encerrada (`now() > fim`) e campanha sem senha
>      cadastrada; ao receber essa recusa, o script apaga os próprios gatilhos.
> - **"Campanha" é termo interno**: nunca em texto que o professor vê.

## ▶ Ponto de retomada

- **Atualizado:** 2026-12-16 11h30 — **plano concluído**; publicar e ligar a campanha são do usuário
- **Etapa 4 — Conferência ponta a ponta com a planilha real** (`opus`) — concluída
- **Script instalado pelo usuário** (versão = repositório). Ver notas abaixo.
- **Tocados e não verificados:** nenhum
- **Em execução:** nenhum subagente
- **11h07 — script instalado e sincronizando** (gatilho 1 min; `onEdit` recusado, esperado). `sincronizada_em` avançando (atraso < 1 min). Resposta: `linhas 154, casadas 152, atribuidas 42`. **2 sem par:** na planilha, linha 66 "Dulce · Tarde · 1ª ETAPA PRÉ J" (na carga é Ayrton Senna) e linha 69 "Félix · Tarde · 3º ANO B", atribuída (na carga é Dulce). Parece a coluna Escola escorregada uma linha nesse trecho. Contagem de atribuídas: planilha 44 (minha leitura gviz) × banco 42 — reconferir.
- **11h19 — resolvido:** era edição acidental; a Secretaria corrigiu. Planilha 154 turmas, linhas 63–75 de volta ao original; banco 154/154 casadas (Dulce 3º B atribuída). Atribuídas: planilha 48 × banco 47 na sincronia anterior à leitura (diferença de tempo — reconferir).
- **Alerta por e-mail: feito e desfeito** (11h22) — a Secretaria travou a edição das colunas Escola e Turma. O repositório voltou a ser idêntico à versão instalada no Google (leitura por `Sheets.Spreadsheets.Values.get`, 3 escopos). Testes 22 verdes.
- **Sub-tarefas da Etapa 4:**
  - [x] 4.1 Banco: `sincronizada_em` < 2 min e contagem de atribuídas — 11h22: atraso 2 s, 154 turmas, 51 atribuídas
  - [x] 4.2 Planilha: contagem pelo Chrome — 11h22: 154 turmas, 51 atribuídas → **bate**
  - [x] 4.3 Portão `--final` — lint, tipos, testes, build OK; e2e 74/75. A falha (`@navegacao` "logo do Google", 12 px < 26) é **anterior ao plano**: `BottomNav` em `bottom-[calc(0.75rem…)]` desde 9fb638a (2.5.1, 11/11); nada deste plano encosta na barra. Não corrigida aqui (decisão de layout do usuário).
  - [x] 4.4 Encerramento: CHANGELOG, DOC, PRD 3.7, maintenance.yml
  - [x] 4.5 Frontmatter `concluido` + `git mv` para `concluidos/`
- **Próxima ação:** 4.1 — consultar banco. Histórico: 11h04: `SpreadsheetApp.openById` recusado com `spreadsheets.readonly` (exige escopo completo) → leitura trocada por `Sheets.Spreadsheets.Values.get(PLANILHA_ID,'A:Z')` (serviço avançado declarado no manifesto); usuário recolando os dois arquivos.

## Progresso

- [x] 1. Banco: função de sincronização — `opus`
- [x] 2. Apps Script e instruções de instalação — `opus` *(depende de 1)*
- [x] 3. App: tabela com situação, contagem de livres e atualização a cada minuto — `opus` *(depende de 1)*
- [x] 4. Conferência ponta a ponta com a planilha real — `opus` *(depende de 2 e 3)* · ⛔ portão: script instalado pelo usuário; publicar e ligar a campanha são do usuário

## Etapas

### Etapa 1 — Banco: função de sincronização

**Executor:** `opus` · **Depende de:** — · **Paralelo com:** — · **Portão:** —

**Objetivo:** existe uma função no banco que recebe o retrato da planilha, marca `atribuida` nas turmas da campanha,
recalcula `vagas` como o número de turmas livres e registra a hora da sincronização; `pqe_campanha_no_ar()` devolve
essa hora.

**Especificação:**

- **Contexto:** o Apps Script (Etapa 2) chama a função pela API REST do Supabase (`POST /rest/v1/rpc/<função>`, com a
  chave publicável no `apikey`), mandando todas as linhas da planilha já interpretadas. A função é a única porta de
  escrita, protegida por uma senha cujo **hash** fica no banco.
- **Ler:** `db/migrations/20261111_pqe_campanhas.sql`, `db/migrations/20261216_pqe_campanha_turmas.sql`,
  `db/campanhas/2026-12-16-atribuicao-desc-2027.sql`, `api/_lib/campanhas.ts`, `src/lib/campanha.ts`.
- **Alterar/criar:** `db/migrations/20261216_pqe_campanha_sincronizar.sql` (nova); `api/_lib/campanhas.ts` e
  `src/lib/campanha.ts` (campo `sincronizada_em?: string | null` em `CampanhaNoAr`); `src/types/school.ts` e
  `api/_lib/campanhas.ts` (`atribuida?: boolean` em `Turma`).
- **Fazer:**
  1. Migration:
     - `alter table praqualescola.campanhas add column if not exists sincronizada_em timestamptz;`
     - tabela `praqualescola.campanha_sincronia (campanha text primary key references praqualescola.campanhas(id), senha_hash text not null)`,
       RLS ligado e **nenhum** grant a `anon`/`authenticated`.
     - `public.pqe_campanha_sincronizar(p_campanha text, p_senha text, p_linhas jsonb) returns jsonb`,
       `security definer`, `set search_path = ''`. `p_linhas` = lista de
       `{"escola": "<texto da planilha>", "ano": "pre2", "letra": "A", "periodo": "manha", "atribuida": true}`.
       - Senha: compara `encode(extensions.digest(p_senha, 'sha256'), 'hex')` (ou `sha256(convert_to(...))`,
         nativa do Postgres ≥ 11 — preferir esta, sem extensão) com `senha_hash`; errada ou campanha sem linha em
         `campanha_sincronia` → `raise exception` com mensagem em português (sem dizer qual parte falhou).
       - Casamento da escola: normalizar os dois lados — tirar sufixo entre parênteses (`\s*\([^)]*\)\s*$`), tirar
         " - Integral", acentos (`translate` com a tabela de acentuados→sem acento; não depender de `unaccent`),
         caixa e espaços repetidos — e comparar com `nome_na_fonte` normalizado da mesma campanha. Turma casa por
         `ano`, `letra`, `periodo` dentro do `turmas` da escola.
       - Para cada escola da campanha: reescrever `turmas` com `atribuida` = `true` se alguma linha casada diz
         atribuída, senão `false`; `vagas` = quantas ficaram livres. Linhas sem par não mudam nada.
       - Campanha encerrada (`now() > fim`) → `raise exception 'encerrada'` (o script se desliga ao ver isso).
         Só toca linhas de `campanha_vagas` com `campanha = p_campanha`.
       - `update praqualescola.campanhas set sincronizada_em = now()`.
       - Retorna `{"linhas": n, "casadas": n, "atribuidas": n, "livres": n, "sem_par": [<as linhas sem par>]}`.
       - `grant execute ... to anon` (a senha é a proteção); revogar de `public` o resto como nas outras funções.
     - `create or replace function public.pqe_campanha_no_ar()` igual à atual + `'sincronizada_em', c.sincronizada_em`.
  2. Aplicar com `apply_migration` (MCP Supabase "Dados"). Gerar a senha localmente
     (`node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`), gravar **só o hash** com
     `execute_sql` (`insert into praqualescola.campanha_sincronia values ('atribuicao-desc-2027', '<hash>')`) e
     guardar a senha em `.env.local` como `SINCRONIA_DESC_SENHA=` (arquivo ignorado pelo git — conferir com
     `git check-ignore .env.local`). **Nunca** escrever a senha no repositório, no plano ou no chat.
  3. Testar no banco com `execute_sql`: senha errada → erro; retrato real da planilha (ler pelo Chrome, ver
     Contexto) mandado à função → `casadas = 154`, `sem_par = []`, `atribuidas` = número de linhas com professor;
     `pqe_campanha_no_ar()` (campanha desligada não aparece — conferir direto na tabela) mostra `atribuida` e
     `vagas` recalculado. Esse retrato é o estado verdadeiro: pode ficar gravado.
- **Não fazer:** mexer em tela (Etapa 3); apagar linhas; mudar `ligada`/datas da campanha.
- **Convenções:** migrations com comentário de cabeçalho como as existentes; mensagens de erro em português;
  `src/` não importa de `api/` (espelhar tipos).

**Critérios de aceite:**

- [ ] **Comportamento:** `select public.pqe_campanha_sincronizar('atribuicao-desc-2027', 'errada', '[]')` falha com
  mensagem em português.
- [ ] **Comportamento:** com o retrato real, o retorno tem `casadas = 154` e `sem_par = []`; `select sum(vagas)
  from praqualescola.campanha_vagas where campanha = 'atribuicao-desc-2027'` = 154 − atribuídas.
- [ ] **Comportamento:** `has_function_privilege('anon', 'public.pqe_campanha_sincronizar(text,text,jsonb)', 'execute')`
  = true; `anon` não lê `praqualescola.campanha_sincronia`.
- [ ] **Portão:** `node .claude/scripts/portao.mjs`
- [ ] **Escopo:** só migration e os tipos espelhados.

---

### Etapa 2 — Apps Script e instruções de instalação

**Executor:** `opus` · **Depende de:** 1 · **Paralelo com:** — · **Portão:** —

**Objetivo:** existe no repositório o script pronto para colar no Google Apps Script, com o interpretador de linhas
coberto por teste contra as 154 linhas reais, e o passo a passo para o usuário instalar.

**Especificação:**

- **Contexto:** o script roda na conta Google do usuário (que tem edição na planilha), como **projeto avulso** em
  script.google.com (não vinculado à planilha da Secretaria). Lê a planilha, interpreta cada linha e chama a função
  da Etapa 1.
- **Criar:** `db/campanhas/apps-script/sincronizar-atribuidas.js` (JavaScript V8 puro, sem `import`/`export`; o
  usuário cola como `Código.gs`); `db/campanhas/apps-script/sincronizar-atribuidas.test.ts`;
  `db/campanhas/apps-script/LEIAME.md` (passo a passo em português simples). Alterar `vitest.config.ts`
  (`include` + `"db/**/*.test.ts"`).
- **Fazer:**
  1. Funções puras: `lerTurma(texto)` → `{ano, letra}` ou `null` ("BERÇÁRIO A - Integral" → bercario/A;
     "INFANTIL I B" → infantil1/B; "INFANTIL II D" → infantil2/D; "1ª ETAPA PRÉ C" → pre1/C; "2ª ETAPA PRÉ A" →
     pre2/A; "3º ANO D" → ano3/D; tolerar espaços extras, caixa e "- Integral"); `lerPeriodo("Manhã")` → `manha`;
     `montarLinhas(valores)` (matriz de `getValues()`, cabeçalho na 1ª linha, colunas achadas **pelo nome do
     cabeçalho**, não pela posição) → lista para a função, pulando linhas vazias; nunca inclui `Matrícula` nem
     `Professor Atribuído` no que envia (só o booleano).
  2. `sincronizar()`: `SpreadsheetApp.openById(ID).getSheets()[0].getDataRange().getValues()` → `montarLinhas` →
     `UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/pqe_campanha_sincronizar', {method:'post', contentType:
     'application/json', headers:{apikey: CHAVE_PUBLICAVEL, Authorization: 'Bearer ' + CHAVE_PUBLICAVEL}, payload:
     JSON.stringify({p_campanha, p_senha, p_linhas}), muteHttpExceptions: true})`; registra no log o retorno
     (contagens e `sem_par`). `LockService` para não rodar duas vezes ao mesmo tempo. Constantes no topo: ID da
     planilha, URL do Supabase e chave **publicável** (pegar com `get_publishable_keys` do MCP; pode ir no código).
     **A senha vem de `PropertiesService.getScriptProperties().getProperty('SENHA')`**, nunca no código.
  3. `instalar()`: apaga gatilhos antigos do projeto e cria `ScriptApp.newTrigger('sincronizar').forSpreadsheet(ID).onEdit().create()`
     e `ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(1).create()`; roda `sincronizar()` uma vez.
     Se `forSpreadsheet` falhar, o de 1 min sozinho basta (registrar no LEIAME).
  3b. **Risco zero (decisão 5):** criar `db/campanhas/apps-script/appsscript.json` com `oauthScopes` só de leitura
     (ver Contexto) e `timeZone: America/Sao_Paulo`; LEIAME manda ativar "Mostrar o arquivo de manifesto" e colar.
     Recusa de campanha encerrada/sem senha → `sincronizar()` apaga os gatilhos do projeto.
     Teste que lê o `.js` e reprova se achar método de escrita de planilha (lista da decisão 5c) e que confere o
     manifesto sem escopo `spreadsheets` de escrita nem `drive`.
  4. Teste: carregar o `.js` com `node:vm` (`vm.runInNewContext(codigo, contexto)`) e testar as funções puras.
     Fixture: as linhas reais (só Escola, Período, Turma) lidas pelo Chrome com `headers=1`, gravadas em
     `db/campanhas/apps-script/amostra-planilha.csv` (sem colunas de pessoa). Asserção: as 154 linhas interpretadas,
     casadas por (nome sem parênteses, ano, letra, período), batem 1 a 1 com
     `db/campanhas/2026-12-16-atribuicao-desc-2027.csv`.
  5. `LEIAME.md`: abrir script.google.com com a conta que tem edição → Novo projeto → colar o código → Configurações
     do projeto → Propriedades do script → `SENHA` = valor de `SINCRONIA_DESC_SENHA` no `.env.local` → selecionar
     `instalar` e Executar → autorizar → conferir o log. Como desligar: apagar os gatilhos (ícone de relógio).
- **Não fazer:** instalar o script nem clicar em autorizações (é do usuário); mexer no app.
- **Convenções:** segredos fora do repositório (regra 4 do AGENTS.md).

**Critérios de aceite:**

- [ ] **Comportamento:** `npx vitest run db/campanhas/apps-script` passa; as 154 linhas da amostra casam com o CSV da carga.
- [ ] **Comportamento:** `grep -n "SENHA\|senha" db/campanhas/apps-script/sincronizar-atribuidas.js` mostra só a leitura da propriedade, nenhum valor.
- [ ] **Comportamento:** rodar a mesma montagem (`montarLinhas`) sobre a planilha lida pelo Chrome e mandar à função
  com a senha do `.env.local` (por `execute_sql` ou `curl` local) → `casadas = 154`.
- [ ] **Portão:** `node .claude/scripts/portao.mjs`
- [ ] **Escopo:** só `db/campanhas/apps-script/` e `vitest.config.ts`.

Ao fechar: mostrar ao usuário o caminho do `LEIAME.md` e pedir que instale **enquanto** a Etapa 3 segue
(`revezamento: continuar`).

---

### Etapa 3 — App: tabela com situação, contagem de livres e atualização a cada minuto

**Executor:** `opus` · **Depende de:** 1 · **Paralelo com:** — · **Portão:** —

**Objetivo:** o app mostra as turmas atribuídas riscadas no formato do artboard, conta as livres e se atualiza sozinho
com a tela aberta.

**Especificação:**

- **Contexto:** ver decisão 2 e 3 do Contexto. `vagas` do banco já é o número de livres (Etapa 1), então marcador,
  filtro "Só com vagas", ordenação e resumo de Favoritos seguem sem mudar regra.
- **Ler:** `src/components/TabelaTurmas.tsx`, `SchoolListCard.tsx`, `SchoolDetailModal.tsx`, `PrioritiesList.tsx`,
  `src/pages/Lista.tsx`, `src/pages/Favoritos.tsx` (faixa `resumo-campanha` = padrão da faixa nova),
  `src/contexts/CampaignContext.tsx`, `api/campanha.ts`, `e2e/atribuicao.spec.ts`, `e2e/fixtures/campanha.ts`,
  `design-system/README.md`. Artboard: https://claude.ai/artifact/1J2EndBhF2pfj9GHSHsrSz (`read_file` do MCP
  claude-artifacts, `project/Main.dc.html` e `project/Detalhe.dc.html`).
- **Alterar:** os arquivos acima + `src/lib/campanha.ts` (funções puras novas) e testes.
- **Fazer:**
  1. `src/lib/campanha.ts`: `contarLivres(turmas)` → `{livres, total}`; `horaBrasilia(iso)` → "10h42" (reusar
     `partesBrasilia`); total da faixa = soma sobre `campanha.turmas` (livres e total).
  2. `TabelaTurmas`: cabeçalho `TURMA · PERÍODO · SITUAÇÃO` também na compacta; período só texto (tirar `Sun`/
     `Sunset`); selo `LIVRE` verde / `ATRIBUÍDA` cinza; linha atribuída riscada com bolinha vazada; **na sede
     (tipo `sede`) manter o destaque atual** (selo SEDE) — a coluna SITUAÇÃO vale para as duas; prop
     `curta` (Favoritos) troca `ATRIBUÍDA` por `ATRIB.` se não couber em 200px (medir no e2e a 390px).
  3. Cartão da lista e detalhe: no lugar da contagem, "X de Y livres" (sucesso) ou "Nenhuma livre" (muted). Detalhe:
     linha "Conforme a planilha da Secretaria, atualizado às HHhMM" sob a tabela, só com `sincronizada_em`.
  4. `Lista.tsx`: faixa no topo (mesmo visual do `resumo-campanha`, `data-testid="resumo-atribuicao"`) só em
     atribuição com `sincronizada_em`: `campanha.nome`, "**L de T** ainda livres." e "Atualizado às HHhMM".
  5. `CampaignContext`: rebuscar `/api/campanha` a cada 60 s enquanto `document.visibilityState === "visible"` e
     ao voltar a ficar visível; manter a campanha anterior se a busca falhar. `api/campanha.ts`: cache
     `public, s-maxage=30, stale-while-revalidate=30`.
  6. Testes: unidade de `contarLivres`/`horaBrasilia`; e2e `@atribuicao` atualizado (fixture com uma turma
     `atribuida: true` e `sincronizada_em`), cenários abaixo. Capturas a 390px conferidas contra o artboard.
- **Não fazer:** mexer no banco ou no script; mudar texto do aviso de abertura (`CampaignBanner`).
- **Convenções:** invocar `frontend-design` com `design-system/README.md` antes do markup; classes de token
  (`text-faint`, `bg-sucesso-bg`…), nada de paleta crua; "campanha" nunca na tela; testes e2e importam de
  `e2e/fixtures/base.ts`.

**Cenários de interface** — tag `@atribuicao`:

1. Professor abre `/lista` com atribuição no ar (Jonas: 1º ano A DESC **atribuída**, Pré 1 G Sede livre) → no cartão
   do Jonas vê o cabeçalho TURMA/PERÍODO/SITUAÇÃO, "1º ano A" riscado com "ATRIBUÍDA", "Pré 1 G" com "LIVRE", e
   "1 de 2 livres"; no topo, a faixa com "ainda livres" e "Atualizado às".
2. Professor abre o detalhe do Jonas → tabela com SITUAÇÃO, sem ícones de sol, e "Conforme a planilha da Secretaria,
   atualizado às".
3. Escola com todas as turmas atribuídas → "Nenhuma livre"; com "Só escolas com vagas" ligado, ela some da lista.
4. Em Favoritos (390px) a tabela compacta cabe sem cortar o selo.
5. Com a tela aberta, a campanha muda no servidor (rota interceptada responde diferente na 2ª chamada) → em até
   ~60 s a turma aparece riscada sem recarregar (usar `page.clock` para avançar o tempo).

**Critérios de aceite:**

- [ ] **Comportamento:** `contarLivres([{…atribuida:true},{…}])` = `{livres:1,total:2}`; `horaBrasilia('2026-12-16T13:42:00Z')` = `'10h42'`.
- [ ] **Portão:** `node .claude/scripts/portao.mjs --e2e atribuicao` (e `--e2e campanha`, que usa o mesmo contexto)
- [ ] **Escopo:** o diff não toca banco nem `db/campanhas/apps-script/`.

---

### Etapa 4 — Conferência ponta a ponta com a planilha real

**Executor:** `opus` · **Depende de:** 2 e 3 · **Paralelo com:** — · **Portão:** ⛔ script instalado pelo usuário;
publicar o app e ligar a campanha são decisões do usuário

**Objetivo:** confirmado que uma edição real da planilha chega ao banco em ~1 min e ao app.

**Especificação:**

- **Fazer:** (1) perguntar se o usuário instalou o script (`LEIAME.md`); sem isso, `aguardando_usuario`.
  (2) `select sincronizada_em from praqualescola.campanhas where id = 'atribuicao-desc-2027'` avança a cada minuto.
  (3) Contar as atribuídas na planilha pelo Chrome (só a contagem, nunca os nomes) e comparar com
  `jsonb_path_query` das turmas `atribuida = true` no banco — devem bater. (4) Portão final
  `node .claude/scripts/portao.mjs --final`. (5) Encerramento do plano. (6) Lembrar o usuário: publicar
  (`git-deploy`) e ligar a campanha no `/admin` são dele; antes de publicar, o app em produção já mostra `vagas`
  = livres (sem risco), mas não as riscas.
- **Não fazer:** publicar, ligar a campanha, editar a planilha.

**Critérios de aceite:**

- [ ] **Comportamento:** `sincronizada_em` com menos de 2 min; contagem de atribuídas igual na planilha e no banco.
- [ ] **Portão:** `node .claude/scripts/portao.mjs --final`

## Encerramento do plano

- [ ] Portão de fim de plano: `node .claude/scripts/portao.mjs --final`
- [ ] `CHANGELOG.md` — entrada única em `[Unreleased]`: turmas já escolhidas aparecem riscadas e a lista se atualiza sozinha
- [ ] `ref/DOC.md` (campanha_sincronia, `pqe_campanha_sincronizar`, `sincronizada_em`, Apps Script, polling) e `ref/PRD.md` 3.7 (turmas atribuídas riscadas; vagas = livres)
- [ ] `.github/maintenance.yml` — item para desligar o Apps Script e apagar o hash de `campanha_sincronia` depois da atribuição (due 2026-12-18)
- [ ] Migration já aplicada pelo agente; nada pendente de produção
- [ ] Frontmatter → `status: concluido`; `git mv` deste arquivo para `ref/planos/concluidos/`

## Diário de execução

<!-- HISTÓRICO: uma entrada por etapa, no máximo 10 linhas. Nunca apague entradas anteriores. -->

### 2026-12-16 — Etapa 1 (`opus`)

- **Feito:** migration `20261216_pqe_campanha_sincronizar.sql` aplicada (MCP, projeto Dados): `campanhas.sincronizada_em`, `campanha_sincronia` (hash sha256, RLS, sem grant), `pqe_nome_comparavel`, `pqe_linhas_casadas` (sem tabela temporária: plano em cache quebraria em conexão reaproveitada), `pqe_campanha_sincronizar` (anon executa; senha errada → "Sincronização recusada."; após `fim` → `encerrada`), `pqe_campanha_no_ar` + `sincronizada_em`. Senha em `.env.local` (`SINCRONIA_DESC_SENHA`), hash gravado. Tipos espelhados (`atribuida`, `sincronizada_em`).
- **Verificado:** POST real em `/rest/v1/rpc/pqe_campanha_sincronizar` com a chave publicável `sb_publishable_6mh1ihgP81j4FAKc26DxOQ_aONil94m` → `linhas 154, casadas 154, sem_par [], atribuidas 23, livres 131`; outras campanhas intocadas; anon não lê `campanha_sincronia`. Estado real gravado.
- **Planilha (para a Etapa 2):** 2 linhas de título antes do cabeçalho (`Escola, Período, Turma, Substituição?, Matrícula, Professor Atribuído`; no gviz o cabeçalho de Matrícula vem vazio) → achar o cabeçalho pelo conteúdo. Variações de turma: "INFANTIL I/l/1", "INFANTIL II/ll/2" (com espaço duplo às vezes), "1ª ETAPA PRÉ", "Pré 1", "3º ANO", "- Integral". Sufixos de escola: "Caic CMEI (Aníbal|Jonas|Lucinéia)"; "José Gonçalves da Silva (Seu Juquinha) EM" tem parênteses no meio (a normalização do banco tira só o sufixo final, dos dois lados — casou). Leitor validado (0 falhas em 154) — usar o mesmo: `lerTurma` normaliza NFD, tira `ªº°`, regex `^INFANTIL ?(I|L|1|II|LL|2)$`, `^([12])A? ?ETAPA PRE$`/`^PRE ?([12])$`, `^([1-5])O? ?ANO$`. Leitura no Chrome pela visão `htmlview` (somente leitura) + fetch gviz `headers=0`.
- **Desvios:** portão falhava com "Vitest failed to find the runner" porque a sessão abre a pasta como `c:\` (minúsculo); rodar de `C:\dev\praqualescola` (PowerShell `Set-Location C:\dev\praqualescola`). Não é defeito de código.
- **Pendências:** nenhuma.

### 2026-12-16 — Etapa 2 (`opus`)

- **Feito:** `db/campanhas/apps-script/` — `sincronizar-atribuidas.js` (V8 puro: `lerTurma`, `lerPeriodo`, `montarLinhas` com cabeçalho achado pelo conteúdo e herança de escola/período em célula mesclada, `deveDesligar`, `sincronizar` com `LockService`, `instalar`/`desinstalar`), `appsscript.json` (só `spreadsheets.readonly`, `external_request`, `scriptapp`), `amostra-planilha.csv` (154 linhas, `escola;periodo;turma;atribuida`, sem pessoa), teste vitest (22), `LEIAME.md`. `vitest.config.ts` inclui `db/**/*.test.ts`.
- **Verificado:** 154 linhas da amostra casam 1 a 1 com a carga; teste reprova método de escrita e escopo além do manifesto. POST real (só header `apikey`, como o script) → `linhas 154, casadas 154, sem_par [], atribuidas 27, livres 127`; senha errada → 400 "Sincronização recusada." e `deveDesligar` = true. Portão verde.
- **Desvios:** a página não consegue mandar dados ao `localhost` (o Chrome trava a chamada pedindo permissão de rede local — não aprovada); amostra transcrita em blocos compactos e conferida por hash contra a página. CSV da carga usa aspas duplas em nomes com `"` — o teste trata.
- **Pendências:** usuário instalar o script (LEIAME) antes da Etapa 4.

### 2026-12-16 — Etapa 3 (`opus`)

- **Feito:** `contarLivres`/`contarLivresCampanha`/`horaBrasilia` (+ unidade); `TabelaTurmas` com cabeçalho TURMA·PERÍODO·SITUAÇÃO em todas, período só texto, selo LIVRE/ATRIBUÍDA, linha riscada e bolinha vazada, `data-atribuida`; SEDE virou selo ao lado do nome (DESC implícito); `curta` (Favoritos: colunas 44/48, cabeçalho 0.6rem, "ATRIB."). `ContagemLivres` ("X de Y livres"/"Nenhuma livre") no cartão e no detalhe; linha "Conforme a planilha da Secretaria, atualizado às HHhMM"; faixa `resumo-atribuicao` na Lista (abaixo dos chips). `CampaignContext` rebusca a cada 60 s visível e ao voltar a ficar visível, `no-store`, só troca o estado se mudou, mantém o anterior em erro de rede. `api/campanha.ts` cache 30/30 (falha do banco segue virando `null` em cache — mantido de propósito para não martelar o banco).
- **Verificado:** portão verde com `--e2e atribuicao` (6 cenários, incluindo rebusca com `page.clock` e ausência de transbordo em Favoritos a 390px) e `--e2e campanha`. Capturas conferidas com o artboard.
- **Desvios:** no PowerShell, `--grep @atribuicao` sem aspas é splatting e roda nada — usar `'@atribuicao'`. Primeira rodada teve timeout de navegação (servidor frio), não repetiu.
- **Pendências:** Etapa 4 depende do script instalado pelo usuário.

### 2026-12-16 — Etapa 4 (`opus`)

- **Feito:** conferência ao vivo às 11h22: planilha (fetch gviz na visão `htmlview`, só contagem) 154 turmas / 51 atribuídas × banco 154 / 51; `sincronizada_em` com 2 s de atraso. Encerramento: CHANGELOG (Adicionado + Alterado), PRD 3.7, DOC (sincronia, polling, cache 30 s, `apps-script/`), item `desligar-sincronia-atribuicao-desc` (due 2026-12-18) na agenda.
- **Verificado:** portão `--final`: lint, tipos, testes, build OK; e2e 74/75.
- **Desvios:** a falha restante (`@navegacao` "logo do Google": barra a 12 px do fundo, teste pede ≥ 26) é anterior ao plano — `BottomNav` mudou para `0.75rem` em 9fb638a (2.5.1, 11/11) e o teste não acompanhou. Fora do escopo; deixada para o usuário decidir.
- **Pendências:** publicar e ligar a campanha são do usuário. Migration já aplicada em produção.
