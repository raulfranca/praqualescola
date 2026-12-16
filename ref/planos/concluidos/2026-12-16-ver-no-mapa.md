---
status: concluido
revezamento: continuar
criado: 2026-12-16
demanda: Botão "Ver no mapa" no detalhe da escola, endereço próprio por escola (?escola=) e prévia com o nome da escola no WhatsApp
---

# Plano — Ver no mapa e endereço próprio por escola

> **Demanda original:** no detalhe da escola (Lista e Favoritos), um botão "Ver no mapa" entre "Adicionar aos
> Favoritos" e "Como Chegar?", que leva ao mapa com a escola aproximada. Cada escola ganha endereço próprio
> (`/?escola=<código INEP>`), e a prévia desse endereço no WhatsApp/redes mostra o nome da escola. **Exigência do
> usuário:** investigar diligentemente qualquer chance de quebrar o app ou bagunçar outras partes; cada risco vira
> verificação explícita.
>
> **Contexto investigado:**
> - Desenho aprovado: `ref/specs/2026-12-16-ver-no-mapa-design.md` (ler inteiro antes de qualquer etapa). Decisões
>   do usuário: detalhe **fecha** ao clicar; pino da escola em foco aparece **mesmo filtrado**, **igual aos demais**;
>   aviso de filtros vira **"Exibindo 5 escolas filtradas + 1"**; código fica no endereço enquanto a escola está em
>   foco; sem botão Compartilhar; prévia por **função na Vercel**.
> - Rotas: `src/App.tsx` (`/` = `Index`, `/lista`, `/favoritos`; cada página monta o próprio `SchoolDetailModal` e
>   tem seu `selectedSchool`). Mapa: `src/components/MapView.tsx` — já faz `panTo` + zoom ≥ 16 quando
>   `selectedSchool` muda (linhas ~112-118); enquadramento automático por `fitBoundsToMarkers` com debounce de 300 ms,
>   suspenso por `enquadramentoManualRef`, que é **zerado** a cada mudança de `retomarEnquadramento`. `Index`
>   incrementa `retomarEnquadramento` num `useEffect` dos filtros, que **roda também na montagem**.
> - Aviso de filtros: `src/components/FilterToast.tsx`, montado em `Index.tsx` (~linha 381) com
>   `schoolCount={filteredSchools.length}`. Filtros vivem em `FilterContext` (memória da sessão, sem localStorage).
> - **Decisões do usuário na aprovação do plano:** o botão aparece **também no detalhe aberto pelo mapa** (as
>   ferramentas não podem sumir nem mudar de lugar); **corrigir o 404** de `/lista` e `/favoritos` junto.
> - **Produção hoje:** sem `vercel.json`. `/` e `/remocao/` dão 200; **`/lista` e `/favoritos` acessados direto dão
>   404** (`X-Vercel-Error: NOT_FOUND`), tanto em `praqualescola.vercel.app` quanto no preview da `dev`
>   (`praqualescola-git-dev-raulcabrals-projects.vercel.app`, público, sem proteção). O service worker mascara isso
>   para quem já tem o app.
> - **Risco central:** na Vercel, `rewrites` de `vercel.json` costumam ser avaliados **depois** do sistema de
>   arquivos; `/` casa com `index.html` estático e o desvio por `?escola=` pode nunca disparar. Etapa 1 decide o
>   mecanismo (rewrite, Routing Middleware ou outro) com evidência.
> - Funções: `api/*.ts` em runtime `edge`, núcleo testável em `api/_lib/`. Leitura de escolas com chave pública:
>   `lerEscolas` em `api/_lib/supabase.ts` (`dados_gerais.escolas`, colunas `codigo_inep`, `tipo`, `nome`, `bairro`);
>   variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` já disponíveis no servidor.
> - PWA: `vite.config.ts` (workbox, `navigateFallbackDenylist` para `/remocao/`). Modo manutenção: `src/main.tsx`
>   consulta `/api/maintenance` antes de montar o app. Tour de primeira visita cobre o mapa (PRD 3.11).
> - e2e: spec importa de `e2e/fixtures/base.ts`; dados de teste em `e2e/fixtures/escolas.ts` (`interceptarSupabase`);
>   campanha em `e2e/fixtures/campanha.ts`. A função da Vercel **não roda** no Vite local nem no e2e.

## ▶ Ponto de retomada

- **Atualizado:** 2026-12-16 — plano concluído
- **Próxima ação:** nenhuma
- **Tocados e não verificados:** nada
- **Em execução:** nenhum subagente
- **Esperando o usuário:** nada
## Progresso

- [x] 1. Investigação de riscos — `opus` · ⛔ portão: só se o mecanismo da prévia mudar o que o usuário aprovou
- [x] 2. Botão "Ver no mapa" e foco no mapa por `?escola=` — `opus` *(depende de 1)*
- [x] 3. Pino forçado, aviso "+1" e fim do foco — `opus` *(depende de 2)*
- [x] 4. Função de prévia com o nome da escola — `opus` *(depende de 1; paralelo com 2 e 3)*
- [x] 5. Verificação no preview da Vercel — `opus` *(depende de 3 e 4)* · ⛔ portão: push da branch e conferência da prévia no WhatsApp

## Etapas

### Etapa 1 — Investigação de riscos

**Executor:** `opus` · **Depende de:** — · **Paralelo com:** — · **Portão:** só se a conclusão exigir mudar algo que o usuário aprovou (formato do endereço, comportamento visível)

**Objetivo:** existe no plano uma seção **Riscos e verificações** em que cada risco tem evidência (documentação,
experimento ou leitura de código) e uma verificação atribuída a uma etapa; o mecanismo da prévia está decidido.

**Especificação:**

- **Contexto:** o usuário exigiu que nada do app quebre. Esta etapa não escreve código de produto: investiga e ajusta
  as Especificações das etapas 2-5 conforme o que encontrar.
- **Ler:** o desenho; `vite.config.ts`; `src/main.tsx`; `src/App.tsx`; `src/pages/Index.tsx`, `Lista.tsx`,
  `Favoritos.tsx`; `src/components/MapView.tsx`, `SchoolDetailModal.tsx`, `FilterToast.tsx`, `Tour.tsx`;
  `src/lib/analytics.ts`; `api/*.ts`, `api/_lib/supabase.ts`; `dist/` após `npm run build` (o `sw.js` gerado e o
  `index.html`); documentação oficial da Vercel (pelo agente `web-fetch`): rewrites e `has`, ordem de avaliação com
  arquivos estáticos, Routing Middleware para projetos que não são Next.js, cache de funções entre publicações.
- **Alterar:** só este arquivo de plano.
- **Fazer:** responder, com evidência, cada risco abaixo; registrar na seção *Riscos e verificações* (tabela: risco ·
  evidência · conclusão · verificação · etapa). Acrescentar riscos novos que aparecerem.
  1. **Rewrite em `/` com `?escola=`:** dispara ou o `index.html` estático ganha? Se não dispara, qual mecanismo
     funciona mantendo o endereço `/?escola=<código>` (ex.: Routing Middleware em `middleware.ts` na raiz, com
     `matcher` restrito a `/`). Se só um endereço diferente funcionar (ex.: `/escola/<código>`): **portão**, com as
     opções e a consequência prática de cada uma.
  2. **Criar `vercel.json` (ou `middleware.ts`) muda o que já funciona?** `/`, `/remocao/` e `/remocao` (301),
     `/api/*` (campanha, distancias, maintenance, admin/*), `/version.json`, `/sw.js`, `/manifest.webmanifest`,
     `/assets/*`, `/robots.txt`, ícones.
  3. **404 de `/lista` e `/favoritos`** (bug que já existe): o usuário decidiu **corrigir** — nenhum endereço do app
     pode dar 404. A regra de fallback não pode capturar `/api/`, `/remocao/`, nem arquivos.
  4. **Service worker:** a navegação para `/?escola=` no app instalado é servida pelo `index.html` guardado (ok); a
     resposta da função nunca entra no cache do SW; atualização de versão (`UpdatePrompt`, `version.json`) intacta.
  5. **Cache da resposta da função × nova publicação:** a função não pode servir `index.html` com nomes de arquivos
     de uma publicação antiga. Decidir os cabeçalhos `Cache-Control`.
  6. **Como a função obtém o `index.html` publicado** sem laço (pedir `/index.html` não pode voltar à função) e sem
     depender de proteção de preview.
  7. **Segurança:** o valor de `escola` nunca é ecoado; só o nome vindo do banco entra no HTML, escapado; código
     validado (só dígitos, 8 caracteres); falha do Supabase → página padrão.
  8. **Modo manutenção** continua funcionando quando a página vem da função.
  9. **Enquadramento do mapa:** na montagem do `Index`, o `useEffect` dos filtros incrementa `retomarEnquadramento`,
     que zera `enquadramentoManualRef` e agenda `fitBoundsToMarkers` (300 ms). Descrever a sequência exata e como o
     foco vai prevalecer sobre ela (e sobre a chegada assíncrona das escolas e do Google Maps).
  10. **Tour de primeira visita, aviso de campanha e convite de instalação** para quem abre o link pela primeira vez:
      o foco acontece por baixo e continua lá ao fechar?
  11. **Histórico do navegador:** botão "voltar" no mapa volta para a Lista/Favoritos; remover o parâmetro usa
      `replace` (não cria entrada).
  12. **Medição (GA):** o `page_view` passa a levar `?escola=`? É desejável ou vaza algo? (código INEP é público).
  13. **Testes existentes** que vão a `/` ou dependem do `FilterToast`/`SchoolDetailModal`: listar os que podem ser
      afetados (`e2e/*.spec.ts`, testes Vitest).
  14. **Escola sem coordenada, escola inativa (CAIC) e escolas-sede (`onSelectSchool`)** no detalhe com o botão novo.
- **Não fazer:** código de produto; push; publicar.
- **Convenções que se aplicam:** AGENTS.md regras 5 e 7; ambiente local (PowerShell); nunca chamar `/api/` real em
  e2e. Requisições de leitura (`curl`) aos endereços públicos de produção e preview são permitidas para observar o
  comportamento atual.

**Critérios de aceite:**

- [ ] **Comportamento:** a seção *Riscos e verificações* existe, com os 14 itens respondidos, cada um com evidência
  citada (URL da documentação, saída de comando ou `caminho:linha`).
- [ ] **Comportamento:** o mecanismo da prévia está escrito na Especificação da Etapa 4 com o arquivo exato
  (`vercel.json` e/ou `middleware.ts`) e a regra de roteamento.
- [ ] **Comportamento:** as Especificações das etapas 2-5 incorporam as verificações atribuídas a elas.
- [ ] **Escopo:** `git status` mostra só este plano alterado.

---

### Etapa 2 — Botão "Ver no mapa" e foco no mapa por `?escola=`

**Executor:** `opus` · **Depende de:** 1 · **Paralelo com:** 4 · **Portão:** —

**Objetivo:** no detalhe aberto em qualquer tela (Mapa, Lista, Favoritos) há "Ver no mapa"; o clique fecha o
detalhe e leva a `/?escola=<código>`, onde o mapa mostra a
escola aproximada (zoom ≥ 16) sem abrir o detalhe.

**Especificação:**

- **Contexto:** ver o desenho. Nesta etapa a escola em foco ainda **não** é forçada contra filtros (Etapa 3).
- **Ler:** desenho; *Riscos e verificações* (itens 9-14); `SchoolDetailModal.tsx`; `Lista.tsx`; `Favoritos.tsx`;
  `Index.tsx`; `MapView.tsx`; `design-system/README.md`.
- **Alterar:** `src/components/SchoolDetailModal.tsx` (prop opcional, ex.: `onVerNoMapa?: (school) => void`; botão
  só aparece se a prop existir e a escola tiver coordenadas; ordem: Favoritos · Ver no mapa · Como Chegar?; ícone
  `Map` do `lucide-react`; variante `outline`, igual ao de favoritos; `trackEvent('view_on_map', …)`);
  `src/pages/Index.tsx` também passa `onVerNoMapa` (fecha o detalhe e põe a escola em foco ali mesmo, gravando
  `?escola=` no endereço); `src/pages/Lista.tsx` e `src/pages/Favoritos.tsx` (passam `onVerNoMapa` que fecha o detalhe e faz
  `navigate(\`/?escola=${id}\`)`); `src/pages/Index.tsx` (lê `escola` com `useSearchParams` quando as escolas
  carregam; guarda `escolaEmFoco` separado de `selectedSchool`; código desconhecido → remove o parâmetro com
  `replace`); `src/components/MapView.tsx` (prop nova da escola em foco: enquadra como hoje faz com
  `selectedSchool` e prevalece sobre o enquadramento automático da abertura, conforme o item 9 da investigação).
  Novo `e2e/ver-no-mapa.spec.ts`.
- **Fazer:** invocar `frontend-design` com `args: design-system/README.md` antes do markup. No celular os botões
  empilham (`flex-col`); conferir que os três cabem no desktop (`sm:flex-row`) sem quebrar texto.
- **Não fazer:** pino forçado e "+1" (Etapa 3); função da Vercel (Etapa 4).
- **Decisão do usuário:** o botão aparece nas três telas, sempre na mesma posição — ferramentas não somem nem mudam
  de lugar conforme a tela.
- **Da investigação (itens 9, 11, 14, 15):** endereço é a fonte da verdade (`escolaEmFoco` derivado de
  `searchParams` + `schools`); Lista/Favoritos usam `navigate` (push), o Mapa usa `setSearchParams(…, { replace: true })`;
  código desconhecido só é removido quando `schools.length > 0`. No `MapView`: `focoRef` bloqueia
  `fitBoundsToMarkers` enquanto há foco; estado `mapaPronto` (setado no `onLoad`) + efeito
  `[escolaEmFoco, mapaPronto]` com `panTo` + `setZoom(max(zoom,16))`; `window.__mapaPqe = map` só com
  `import.meta.env.DEV` para o e2e ler `getCenter()`/`getZoom()`. Favoritos monta o modal condicionalmente
  (`Favoritos.tsx:83`) — basta passar a prop.
- **Convenções:** `frontend-design` + design system; e2e com `test`/`expect` de `e2e/fixtures/base.ts`.

**Cenários de interface** — tag `@ver-no-mapa`:

1. Professor na Lista abre "Abdias Júnior Santiago e Silva" → vê os botões na ordem Favoritos · Ver no mapa · Como
   Chegar?
2. Clica "Ver no mapa" → endereço vira `/?escola=35073179`, o detalhe não está aberto, o mapa está centrado na
   escola com zoom ≥ 16.
3. Mesmo fluxo a partir de Favoritos (escola favoritada antes).
4. Abre direto `/?escola=35073179` (link de fora, tour já visto) → mapa centrado na escola, sem detalhe.
5. Abre `/?escola=00000000` → mapa normal, parâmetro some do endereço.
6. No mapa, abre o detalhe de uma escola pelo marcador → o botão "Ver no mapa" está lá, na mesma posição; o clique
   fecha o detalhe, a escola fica em foco e o endereço vira `/?escola=<código>`.
7. Após o passo 2, "voltar" do navegador → volta para a Lista.
8. Abre direto `/?escola=35073179` **com o tour ainda não visto** (`test.use({ tourVisto: false })`) → clica "Pular"
   → mapa continua centrado na escola com zoom ≥ 16.

**Critérios de aceite:**

- [ ] **Comportamento:** cenários 1-8 passam em `node .claude/scripts/portao.mjs --e2e ver-no-mapa`. Centro e zoom do
  mapa conferidos por `window.__mapaPqe` (item 15); centro a menos de ~0,0005° da escola.
- [ ] **Comportamento:** verificações da Etapa 2 listadas em *Riscos e verificações* (itens 4, 9, 10, 11, 13, 14, 15)
  conferidas uma a uma.
- [ ] **Portão:** `node .claude/scripts/portao.mjs --e2e ver-no-mapa`, e as tags do item 13: `escolas`, `caic`,
  `busca`, `campanha`, `atribuicao`.
- [ ] **Escopo:** o diff não toca `api/`, `vercel.json`, `middleware.ts`, `FilterToast.tsx`.

---

### Etapa 3 — Pino forçado, aviso "+1" e fim do foco

**Executor:** `opus` · **Depende de:** 2 · **Paralelo com:** 4 · **Portão:** —

**Objetivo:** a escola em foco aparece no mapa mesmo escondida pelos filtros, com pino igual aos demais; o aviso diz
"Exibindo N escolas filtradas + 1"; o foco termina (parâmetro sai, pino extra some) ao abrir outra escola, mudar
filtro ou buscar.

**Especificação:**

- **Ler:** desenho; *Riscos e verificações*; `Index.tsx` (`filteredSchools`, `useEffect` dos filtros,
  `handleSearchChange`, `handleSelectSchool`); `FilterToast.tsx`; `MapView.tsx`.
- **Alterar:** `src/pages/Index.tsx` (lista para o mapa = `filteredSchools` + escola em foco se ausente; flag de
  "acrescentada"); `src/components/FilterToast.tsx` (prop opcional de extras; texto "Exibindo N escolas filtradas
  + 1" e, para N = 1, "Exibindo 1 escola filtrada + 1"); `e2e/ver-no-mapa.spec.ts`.
- **Fazer:** fim do foco: abrir o detalhe de **outra** escola, mudar qualquer filtro, ou digitar na busca → remove o
  parâmetro com `replace` (o foco é derivado do endereço, Etapa 2). Abrir o detalhe da **própria** escola em foco não
  encerra o foco. **Detectar mudança de filtro por assinatura**, não pelo `useEffect` dos filtros (ele roda na
  montagem): guardar a assinatura dos filtros (`JSON.stringify` de níveis, gestão, vagas, distância, tempo, métrica)
  no momento em que o código aparece no endereço; assinatura diferente → encerra. O pino extra muda
  `schoolIdsString`, mas o `focoRef` da Etapa 2 já bloqueia o reenquadramento (item 9).
- **Não fazer:** aparência diferente para o pino; mudar os filtros do professor.

**Cenários de interface** — tag `@ver-no-mapa` (dados de `interceptarSupabase`, filtros pela interface):

1. Professor desmarca o nível da escola X nos filtros, vai à Lista… (ou Favoritos, que não filtra), abre X, clica
   "Ver no mapa" → o pino de X está no mapa e o aviso diz "Exibindo N escolas filtradas + 1".
2. Sem filtro ativo, "Ver no mapa" → nenhum aviso de filtro aparece.
3. Com X em foco e filtrada, professor muda um filtro → pino de X some, endereço volta a `/`, aviso sem "+1".
4. Com X em foco, professor abre o detalhe de outra escola pelo marcador → endereço volta a `/`.
5. Com X em foco, professor abre o detalhe de X pelo marcador e fecha → X continua em foco, endereço mantém `?escola=`.

**Critérios de aceite:**

- [ ] **Comportamento:** cenários 1-5 passam; teste Vitest do texto do `FilterToast` para N = 1 e N = 5 com e sem
  extra (promover para `src/` se houver padrão de teste de componente; senão cobrir só pelo e2e e registrar no Diário).
- [ ] **Portão:** `node .claude/scripts/portao.mjs --e2e ver-no-mapa` e `--e2e filtros`.
- [ ] **Escopo:** o diff não toca `api/`, `vercel.json`, `middleware.ts`.

---

### Etapa 4 — Função de prévia com o nome da escola

**Executor:** `opus` · **Depende de:** 1 · **Paralelo com:** 2, 3 · **Portão:** —

**Objetivo:** um pedido a `/?escola=<código válido>` na Vercel devolve o `index.html` do app com `<title>`,
`og:title`, `og:description`, `twitter:title` e `twitter:description` da escola; qualquer outro caso devolve a página
padrão; nenhuma outra rota muda de comportamento.

**Especificação:**

- **Contexto:** robôs do WhatsApp e das redes não executam JavaScript. **Mecanismo (Etapa 1, item 1): Routing
  Middleware.** Rewrite do `vercel.json` não serve: o `index.html` estático vence os rewrites em `/`.
- **Ler:** *Riscos e verificações* (itens 1-8, 16); `api/_lib/supabase.ts`; `api/admin/painel.ts` (leitura com
  chave pública); `index.html` (metas atuais: `<title>`, `og:title`, `og:description`, `twitter:title`,
  `twitter:description`); `ref/DOC.md` (variáveis de ambiente).
- **Alterar:**
  - `api/_lib/previa.ts` (núcleo puro e testável): `codigoValido` (`/^\d{8}$/`); leitura de uma escola
    (`/rest/v1/escolas?select=tipo,nome,bairro&codigo_inep=eq.<código>`, `Accept-Profile: dados_gerais`, chave
    pública, `fetchFn` injetável como em `lerEscolas`); escape HTML; troca das 5 metas no texto; função que junta tudo
    e devolve o HTML ou `null` em qualquer falha. + `api/_lib/previa.test.ts`.
  - `middleware.ts` (raiz): `export const config = { matcher: "/" }`; sem `escola` válido → `next()`; senão busca
    `new URL("/index.html", req.url)` e a escola; `null` → `next()`; sucesso → `new Response(html, { headers:
    { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } })`.
    `next` de `@vercel/functions` (instalar). Variáveis: `process.env.VITE_SUPABASE_URL`,
    `process.env.VITE_SUPABASE_PUBLISHABLE_KEY`.
  - `tsconfig.app.json`: incluir `middleware.ts`.
  - `vercel.json` (novo, **correção do 404, aprovada**):
    `{"rewrites":[{"source":"/:caminho((?!api/|remocao)[^.]*)","destination":"/index.html"}]}`.
- **Fazer:** título "`<tipo> <nome>`"; descrição "`<bairro>` · Veja no mapa das escolas de Pindamonhangaba" (sem
  bairro: só a segunda parte). Código inválido (não é 8 dígitos), escola inexistente, erro do Supabase ou do
  `index.html` → `next()`. Escapar `& < > " '`. Plano B de runtime (item 1) só se o build da Vercel recusar — fica
  para a Etapa 5.
- **Não fazer:** chamar Google; ecoar o parâmetro recebido; mexer em `src/`.
- **Convenções:** regra 4 (segredos: só chave pública); padrão `api/_lib/` testável.

**Critérios de aceite:**

- [ ] **Comportamento:** testes Vitest do núcleo: código válido existente → as 5 metas trocadas e o resto do HTML
  idêntico; nome com `&` e `"` sai escapado; código `abc`, `123` e `<script>` → HTML original; Supabase com erro
  (fetch simulado 500) → HTML original; escola inexistente → HTML original.
- [ ] **Portão:** `node .claude/scripts/portao.mjs --build`.
- [ ] **Escopo:** o diff não toca `src/`.

---

### Etapa 5 — Verificação no preview da Vercel

**Executor:** `opus` · **Depende de:** 3, 4 · **Paralelo com:** — · **Portão:** ⛔ o usuário faz (ou autoriza) o
push de uma branch própria (ex.: `ver-no-mapa`) — **não** `dev` nem `main`; depois confere a prévia no WhatsApp

**Objetivo:** evidência, no preview publicado pela Vercel, de que a prévia funciona e nada mais mudou.

**Especificação:**

- **Fazer:** com a URL do preview da branch (formato `praqualescola-git-<branch>-raulcabrals-projects.vercel.app`),
  rodar `curl` comparando com o preview da `dev` (linha de base):
  - `/?escola=<código real>` com `User-Agent` do WhatsApp (`WhatsApp/2.23.20.0`) e de navegador → título da escola;
  - `/?escola=00000000`, `/?escola=abc`, `/` → página padrão, idêntica à da linha de base exceto pelo que se espera;
  - `/remocao/`, `/remocao` (200 direto na Vercel, item 2), `/api/campanha`, `/api/maintenance`, `/version.json`,
    `/sw.js`, `/manifest.webmanifest`, um arquivo de `/assets/`, `/robots.txt`, `/favicon.ico` → mesmo status e tipo
    da linha de base;
  - `/lista`, `/favoritos`, `/lista?x=1` → 200 com o `index.html` do app (correção do 404); um caminho inexistente
    (`/qualquer`) → o app abre e mostra a tela "não encontrada" dele, sem 404 da Vercel; `/assets/nao-existe.js` →
    continua 404 (item 3);
  - Build do preview sem `proxy_runtime_mismatch`; se falhar, aplicar o plano B do item 1 e registrar;
  - publicar de novo (segundo push) e confirmar que a resposta de `/?escola=` aponta para os arquivos novos (item 5).
  - Abrir o link do preview no Chrome (sem app instalado) e conferir o foco no mapa.
  - Todas as demais verificações que a Etapa 1 atribuiu a esta etapa.
- **Não fazer:** push em `dev`/`main`; publicar.

**Critérios de aceite:**

- [ ] **Comportamento:** tabela de resultados no Diário: cada endereço com status/tipo da linha de base e do preview.
- [ ] **Comportamento:** o usuário colou o link do preview no WhatsApp e viu o nome da escola (portão).

## Riscos e verificações

Fontes da Vercel (lidas em 2026-12-16): [vercel-json · rewrites](https://vercel.com/docs/project-configuration/vercel-json)
("precedence is given to the filesystem prior to rewrites being applied"); [Routing Middleware](https://vercel.com/docs/routing-middleware)
("available on all plans", "runs globally before the cache", "Without a matcher, … runs on every request", "must use
the same runtime as your app … `proxy_runtime_mismatch`"); [js-reference](https://vercel.com/docs/routing-middleware/js-reference)
(`next`/`rewrite` de `@vercel/functions`); [CDN cache](https://vercel.com/docs/caching/cdn-cache) (função só é
guardada na CDN com `s-maxage`; estáticos ficam guardados "for the lifetime of the deployment").

| # | Risco | Evidência | Conclusão | Verificação | Etapa |
|---|---|---|---|---|---|
| 1 | Rewrite em `/` com `?escola=` não dispara | Doc vercel-json: sistema de arquivos antes dos rewrites; `/` casa com `dist/index.html`. Produção: `/?escola=35000000` → 200 `X-Vercel-Cache: HIT` (HTML estático) | **Rewrite não serve.** Mecanismo: **Routing Middleware** (`middleware.ts` na raiz, `matcher: "/"`), que roda antes do arquivo e do cache. Endereço `/?escola=` mantido → sem portão. Desvio do desenho ("função em `api/`"): o núcleo fica em `api/_lib/previa.ts`; quem chama é o middleware. Plano B se o build da Vercel recusar o middleware (`proxy_runtime_mismatch`): 1º tentar `export const config = { matcher: "/", runtime: "edge" }`; 2º `routes` (formato antigo do `vercel.json`) com a regra de `/`+`escola` **antes** de `{ "handle": "filesystem" }` | Build do preview sem erro; `curl` do título | 4, 5 |
| 2 | `vercel.json`/`middleware.ts` mudam o que já funciona | `curl` produção (1.4): `/`, `/remocao`, `/remocao/`, `version.json`, `sw.js`, manifest, robots → 200 `public, max-age=0, must-revalidate`; `/api/maintenance` 200 `no-store`. **`/remocao` dá 200 direto, não 301** (o 301 é só do Vite local, `vite.config.ts:13`) | Middleware só casa `/` e devolve `next()` sem `escola` válido; fallback exclui `api/`, `remocao` e caminhos com ponto | Tabela linha de base × preview | 5 |
| 3 | 404 de `/lista`, `/favoritos` | `curl`: 404 `text/plain`; `/xyz` também 404 | `vercel.json`: `{"rewrites":[{"source":"/:caminho((?!api/|remocao)[^.]*)","destination":"/index.html"}]}`. Caminho com ponto (arquivo, existente ou não, inclusive `/assets/*.js` de publicação antiga) **não** cai no fallback e segue 404 — evita servir HTML no lugar de JS | `/lista`, `/favoritos`, `/qualquer` → 200 app; `/assets/nao-existe.js` → 404 | 4, 5 |
| 4 | Service worker | `dist/sw.js`: `NavigationRoute(createHandlerBoundToURL("index.html"), {denylist:[/^\/remocao(\/|$)/]})`; cache em tempo de execução só `version.json`, Maps e Supabase REST | App instalado: navegação a `/?escola=` vem do `index.html` guardado, sem rede → middleware nem é chamado; a resposta do middleware nunca entra no cache do SW. `vite.config.ts` não muda → `UpdatePrompt`/`version.json` intactos | Diff não toca `vite.config.ts` | 2-4 |
| 5 | HTML de publicação antiga | Doc CDN cache: função sem `s-maxage` não é guardada; `index.html` estático é por publicação | Middleware busca `/index.html` **a cada pedido** com `escola` e responde com `Cache-Control: public, max-age=0, must-revalidate` (igual ao estático), sem `s-maxage` | 2º push no preview: `/?escola=` aponta para os `assets/` novos | 4, 5 |
| 6 | Como obter o `index.html` sem laço | Matcher `"/"` não casa `/index.html` | `fetch(new URL("/index.html", req.url))`. Falha (status ≠ 200, proteção de preview, rede) → `next()`: a página padrão sai normalmente. Preview da `dev` é público (sem proteção) | Teste Vitest do núcleo com fetch falhando | 4 |
| 7 | Segurança | — | Código validado `^\d{8}$` antes de qualquer consulta; o parâmetro nunca é ecoado; só `tipo`/`nome`/`bairro` do banco entram no HTML, escapados (`& < > " '`); consulta por `codigo_inep=eq.<código>` com a chave pública (`VITE_SUPABASE_PUBLISHABLE_KEY`, já no servidor, `api/admin/painel.ts:14`); qualquer falha → `next()` | Testes Vitest (critérios da Etapa 4) | 4 |
| 8 | Modo manutenção | `src/main.tsx:23` consulta `/api/maintenance` no navegador antes de montar o app | O HTML do middleware tem os mesmos scripts → manutenção continua igual | Leitura do diff (não toca `main.tsx`) | 4 |
| 9 | Enquadramento automático vence o foco | `useSchoolsData` refaz a busca a cada montagem (`useSchoolsData.ts:13`) → `Index` mostra spinner e só monta `MapView` depois; o `useEffect` dos filtros (`Index.tsx:239`) já incrementou `retomarEnquadramento` → `MapView` monta com `enquadramentoManualRef=false` (`MapView.tsx:87`), agenda `fitBoundsToMarkers` em 300 ms (`:188`) **e** em `onLoad`+100 ms (`:251`, timer não guardado). O efeito de `selectedSchool` (`:112`) sai cedo se `mapRef` é null — e é, até o `onLoad` | Foco precisa de: (a) prop `escolaEmFoco` no `MapView`; (b) ref espelho `focoRef` lida dentro de `fitBoundsToMarkers` → **enquanto houver escola em foco, o enquadramento automático não roda** (cobre os dois timers e a mudança de `schoolIdsString` pelo pino extra); (c) estado `mapaPronto` setado no `onLoad` e efeito em `[escolaEmFoco, mapaPronto]` que faz `panTo` + `setZoom(max(zoom,16))`. Quando o foco acaba por filtro/busca, o `retomarEnquadramento` incrementado já devolve o automático | e2e: centro/zoom após abrir pelo link e pela Lista | 2, 3 |
| 10 | Tour, aviso de campanha, convite de instalação | `Tour.tsx` só desenha balões (não mexe no mapa); `CampaignBanner`, `InstallPromptBanner`, `IOSInstallBanner` são camadas por cima | O foco acontece por baixo e continua ao fechar | e2e: link aberto com tour não visto → "Pular" → mapa ainda centrado na escola | 2 |
| 11 | Histórico | — | **O endereço é a fonte da verdade do foco**: `escolaEmFoco = schools.find(id === searchParams.get("escola"))`. Lista/Favoritos: `navigate("/?escola=…")` (push: "voltar" leva à tela de origem). Mapa: `setSearchParams({ escola }, { replace: true })`. Fim do foco e código desconhecido: remover o parâmetro com `replace`. "Voltar" para `/` sem parâmetro encerra o foco naturalmente | e2e cenário 7 da Etapa 2 | 2, 3 |
| 12 | Medição (GA) | `analytics.ts:16` `ReactGA.initialize` manda `page_view` automático com a URL completa | `page_view` passa a levar `?escola=<INEP>` (código público). Útil para medir links compartilhados; não vaza dado pessoal. Sem mudança | — | — |
| 13 | Testes existentes | e2e que tocam detalhe/aviso: `escolas.spec.ts:58` (botão por nome "Adicionar aos Favoritos" — continua único), `caic`, `campanha`, `atribuicao`, `busca` (capturas só como artefato, sem comparação de imagem); nenhum teste usa o texto "Exibindo". Vitest: nenhum de `FilterToast`/`SchoolDetailModal` | Risco baixo | Etapa 2: `--e2e ver-no-mapa`, `escolas`, `caic`, `busca`, `campanha`, `atribuicao`; Etapa 3: + `filtros`, `distancias` | 2, 3 |
| 14 | Escola sem coordenada, CAIC inativa, escolas-sede | `escolasSupabase.ts:87` `Number(null)` → 0; `SchoolDetailModal.tsx:43` já usa `!lat \|\| !lng`; `active` só muda o selo; sede troca a escola exibida via `onSelectSchool` | Botão some sem coordenada (mesma regra do "Como Chegar?"); CAIC tem botão; sede: botão usa a escola exibida no momento. Escolas ainda carregando ou erro de carga (lista vazia) → **não** remover o parâmetro; só remove quando há escolas e o código não existe | e2e cenário 5 da Etapa 2; leitura | 2 |
| 15 | *(novo)* Teste e2e não enxerga centro/zoom | Nenhum teste atual inspeciona o mapa; Maps carrega com chave fictícia (`base.ts:11`) | Expor a instância do mapa **só em desenvolvimento** (`if (import.meta.env.DEV) window.__mapaPqe = map` no `onLoad`; o e2e roda `vite` dev, `playwright.config.ts:45`) e ler `getCenter()`/`getZoom()`. Se a chave fictícia impedir o mapa, registrar no Diário e usar o rótulo do marcador (aparece com zoom ≥ 15) | Cenários 2, 4, 6 da Etapa 2 | 2 |
| 16 | *(novo)* Middleware fora da checagem de tipos | `tsconfig.app.json:29` inclui só `src` e `api`; `@vercel/functions` não está no `package.json` | Instalar `@vercel/functions` e incluir `middleware.ts` no `tsconfig.app.json` | `portao.mjs` (tipos) | 4 |
| 17 | *(novo)* Rota nova do app no futuro | Fallback é genérico (qualquer caminho sem ponto) | Rotas novas funcionam sem mexer no `vercel.json`; registrar no `ref/DOC.md` | — | encerramento |

## Encerramento do plano

- [x] Portão de fim de plano: `node .claude/scripts/portao.mjs --final`
- [x] `CHANGELOG.md` — entrada única da feature em `[Unreleased]`, para leitor não técnico, e a correção do 404 em "Corrigido"
- [x] `ref/DOC.md` (roteamento da Vercel, função de prévia, parâmetro `escola`) / `ref/PRD.md` (3.2 Mapa, 3.4 aviso de filtros, 3.8 Detalhe)
- [x] `.github/maintenance.yml` — se ficou algo com prazo previsível de revisão
- [x] Migrations pendentes de produção — não se aplica
- [x] Frontmatter → `status: concluido`; `git mv` deste arquivo para `ref/planos/concluidos/`

## Diário de execução

<!-- HISTÓRICO: uma entrada por etapa, no máximo 10 linhas. Nunca apague entradas anteriores. -->

**2026-12-16 — Etapa 1 concluída.** 17 riscos na tabela, com evidência (doc da Vercel, `curl` de produção, `dist/sw.js`,
`caminho:linha`). Decisão principal: rewrite em `/` não dispara (sistema de arquivos vence) → **Routing Middleware**
(`middleware.ts`, `matcher: "/"`) com núcleo em `api/_lib/previa.ts`; endereço e comportamento aprovados não mudam,
então sem portão. Plano B (runtime `edge` ou `routes` antigo) se o build da Vercel recusar. 404: fallback em
`vercel.json` só para caminhos sem ponto, fora de `api/` e `remocao`. Correção de premissa: `/remocao` dá 200 direto na
Vercel (o 301 é só do Vite). Foco no mapa: endereço como fonte da verdade, `focoRef` bloqueando o enquadramento
automático, `mapaPronto` no `onLoad`, mapa exposto só em DEV para o e2e. Sem CLI da Vercel na máquina: nada do
roteamento pôde ser testado localmente — fica todo para a Etapa 5.

**2026-12-16 — Etapa 2 concluída.** Botão "Ver no mapa" (outline, ícone `Map` importado como `MapIcon` para não
sombrear o `Map` global) nas três telas, entre Favoritos e Como Chegar?; some sem coordenada. `Index` deriva
`escolaEmFoco` de `?escola=` **exigindo coordenada** (escola sem lat/lng é tratada como código desconhecido e o
parâmetro sai, senão o `focoRef` travaria o mapa no centro padrão). `MapView`: `focoRef` atribuído no corpo do
render (síncrono, antes dos timers), `mapaPronto`, `__mapaPqe` só em DEV — o mapa abre com a chave fictícia e o e2e lê
centro/zoom. **Desvio:** cenário 6 abre o detalhe pela busca, não pelo marcador (marcadores são canvas do Google, sem
DOM clicável). Cenários 2 e 7 viraram um teste só. Portão + `--e2e ver-no-mapa` verdes (7 testes); tags `escolas`,
`caic`, `busca`, `campanha`, `atribuicao`, `tour`: 38/38. Capturas computador e celular conferidas: três botões
cabem sem quebrar texto (`test-results/ver-no-mapa-botoes-*.png`).

**2026-12-16 — Etapa 3 concluída.** `Index`: `escolasNoMapa` = filtradas + escola em foco (com distância, de
`schoolsWithDistances`) quando os filtros a escondem; `FilterToast` ganhou `acrescentadas`, texto em
`src/lib/avisoFiltro.ts` com Vitest (N = 1 e 5, com e sem extra). Fim do foco: `handleSelectSchool` de outra escola,
qualquer mudança no texto da busca, e assinatura dos filtros (`useRef` gravado quando o código aparece). **Achado útil:**
os marcadores do Google têm `<area title="<nome>">` no DOM — invisíveis para `click()`, mas `dispatchEvent("click")`
abre o detalhe; cenários 4-5 usam isso (o 4 vai do CAIC para um prédio de "Turmas funcionando em"). Pino conferido
pelo `.marker-label`. Portão + `--e2e ver-no-mapa` (12), `filtros`, `distancias` verdes; diff fora de `api/`.

**2026-12-16 — Etapa 4 concluída.** `api/_lib/previa.ts` (código `^\d{8}$`, leitura de uma escola com chave pública,
escape, troca das 5 metas com função substituta — `$` no nome não é interpretado) + 14 testes Vitest (critérios todos,
mais rede caindo e variáveis ausentes). `middleware.ts` (`matcher: "/"`, `next()` em qualquer falha); `next` importado de
`@vercel/functions/middleware` (4.0.1; subcaminho para não puxar o resto do pacote, que pede Node ≥ 22). `vercel.json`
com o fallback do 404; `tsconfig.app.json` inclui `middleware.ts`. Portão `--build` verde; metas do `dist/index.html`
mantêm o formato que a troca espera. Diff da etapa fora de `src/`. Roteamento real só na Etapa 5.

**2026-12-16 — Etapa 5 (aguardando WhatsApp).** Middleware aceito pela Vercel (sem `proxy_runtime_mismatch`, plano B
não precisou). Preview da branch: `RefererNotAllowedMapError` (domínio fora da chave do Maps) → a pedido do usuário,
`ver-no-mapa` foi para `origin/dev` e a linha de base virou a `main` (mesmo commit `79d8fa8` da `dev` antiga).
`main` × `dev`: `/`, `?escola=00000000|abc|<INEP>`, `/remocao(/)`, `/api/campanha`, `/api/maintenance`, `version.json`,
`sw.js`, manifest, asset, robots, favicon → mesmo status/tipo; `/lista`, `/favoritos`, `/lista?x=1`, `/qualquer`: 404 →
200 HTML; `/assets/nao-existe.js` 404 nos dois. Prévia (UA WhatsApp e Chrome): só as 5 metas mudam, `Cache-Control`
igual ao estático, asset do deploy corrente (2º push conferido). **Achado:** quem já tem o app recebe o `index.html`
guardado pelo service worker — título padrão e pacote antigo até atualizar (previsto, item 4). Sem SW, foco no mapa ok.
**Portão:** usuário colou o link da `dev` no WhatsApp — prévia com nome, bairro e ícone da escola (2026-12-16). Etapa 5 concluída.

**2026-12-16 — Encerramento.** Portão `--final`: lint, tipos, testes, build verdes; e2e 86/87. A falha era anterior ao plano:
`@navegacao` exigia 26 px livres sob a barra, que desceu para 12 px na 2.5.1 por decisão do usuário. A pedido dele, o teste
passou a exigir 12 px (`e2e/navegacao.spec.ts`) e `--e2e navegacao` ficou verde. 1ª rodada com `ERR_CONNECTION_REFUSED` em massa:
portão antigo rodando em paralelo na porta 8090. `maintenance.yml`: nada com prazo. Plano movido para `concluidos/`.
