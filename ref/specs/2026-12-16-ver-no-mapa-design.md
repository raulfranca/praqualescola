# Ver no mapa: endereço próprio para cada escola

Data: 2026-12-16

## Intenção

Na **Lista** e nos **Favoritos**, o professor abre os detalhes de uma escola e não tem como ver onde ela fica sem
voltar ao mapa e procurá-la. O botão **"Ver no mapa"** leva direto para o mapa com a escola em foco. Para isso, cada
escola ganha um **endereço próprio** (`/?escola=<código INEP>`). Quem colar esse endereço no WhatsApp ou em outra rede
vê uma prévia com o **nome da escola**.

## Objetivos

- Botão **"Ver no mapa"** (ícone de mapa, `lucide-react`) no detalhe da escola, entre "Adicionar aos Favoritos" e
  "Como Chegar?". Aparece **nas três telas** (Mapa, Lista e Favoritos): o professor não pode ver o botão sumir ou mudar
  de lugar conforme a tela. No mapa, o clique fecha o detalhe e põe a escola em foco ali mesmo.
- O clique leva a `/?escola=<código>`: o detalhe **fecha** e o mapa mostra a escola em foco, aproximada no mesmo zoom
  de quando se abre o detalhe pelo mapa (≥ 16, como faz `MapView`).
- **A escola em foco aparece mesmo que os filtros a escondam.** O pino é **igual aos demais**, sem aparência própria.
- Quando o pino extra aparece, o aviso de filtros diz **"Exibindo 5 escolas filtradas + 1"**, para o número bater com
  os pinos que o professor vê.
- **O código fica no endereço enquanto a escola está em foco.** O foco termina quando o professor abre outra escola, mexe
  num filtro ou na busca. Nesse momento o código sai do endereço e o pino extra some.
- **A prévia no WhatsApp e nas redes traz o nome da escola.** Exemplo: título "CMEI Isabel Pereira da Silva".
- Quem abre o link de fora (app fechado, outra pessoa) cai no mapa com a escola em foco, igual ao botão.

## Também entra

- **Correção do 404:** hoje `/lista` e `/favoritos` abertos direto (ou recarregados no navegador) dão erro 404 em
  produção. O usuário pediu a correção junto: nenhum endereço do app pode dar 404.

## Fora do escopo

- Botão "Compartilhar". No app instalado no celular não há barra de endereço, então lá não há de onde copiar o link.
  Fica para depois.
- Mudar os filtros do professor: eles continuam como estavam.

## Antiobjetivos

- O aviso mostrar um número que não bate com os pinos visíveis: o professor acharia que o app tem defeito.
- O pino sumir sozinho sem ação do professor (zoom, arrastar o mapa).
- A prévia chamar o Google ou qualquer serviço pago.

## Abordagens consideradas

| Caminho | Troca | Decisão |
|---|---|---|
| Código no endereço (`?escola=`) | Dá link compartilhável de graça | **Escolhido** |
| Passar a escola por dentro do app (estado da navegação) | Mesmo trabalho, mas sem link | Descartado |

Para a prévia nas redes (os robôs do WhatsApp e das redes não executam o JavaScript, só leem o HTML):

| Caminho | Troca | Decisão |
|---|---|---|
| **Desvio na Vercel para uma função em `api/`** que entrega o `index.html` com título e descrição da escola | Mesmo tipo de peça que o projeto já usa; nome sempre atual | **Escolhido** |
| Middleware da Vercel | Mesmo efeito, mecanismo novo no projeto | Descartado |
| Página estática por escola, gerada no build (`/escola/<código>`) | Sem função rodando, mas outro formato de endereço e nome desatualizado até a próxima publicação | Descartado |

## Como funciona (decidido)

- **Navegação:** o botão chama `navigate("/?escola=<id>")`. `Index` lê o parâmetro quando as escolas carregam, guarda a
  escola em foco num estado próprio (separado de `selectedSchool`, que abre o detalhe) e o `MapView` enquadra a escola.
- **Pino forçado:** a lista entregue ao `MapView` é `filteredSchools` mais a escola em foco, se ela não estiver lá. O
  `FilterToast` recebe o "+1" só quando a escola em foco foi acrescentada dessa forma.
- **Função de prévia:** arquivo novo em `api/`, com o núcleo testável em `api/_lib/` (padrão do projeto). Um `rewrite`
  em `vercel.json` manda `/` com o parâmetro `escola` para a função. A função busca o `index.html` publicado, lê nome,
  tipo e bairro da escola em `dados_gerais.escolas` com a chave pública (como `lerEscolas`) e troca `<title>`,
  `og:title`, `og:description`, `twitter:title` e `twitter:description`. Para os navegadores a página é a mesma; o app
  lê o parâmetro normalmente.

## Decisões minhas (corrigir se discordar)

- **Título da prévia:** "`<tipo> <nome>`" (ex.: "CMEI Isabel Pereira da Silva"). **Descrição:** "`<bairro>` ·
  Veja no mapa das escolas de Pindamonhangaba".
- **Código inválido ou desconhecido:** o app ignora e abre o mapa normal, tirando o parâmetro do endereço. A função
  devolve a prévia padrão.
- **Falha do Supabase na função:** devolve a página com a prévia padrão. O app abre de qualquer jeito.
- **Escola sem coordenada:** o botão não aparece (mesma regra do "Como Chegar?").
- **Medição:** evento `trackEvent('view_on_map', …)` no clique, no padrão dos outros botões.

## Exigência do usuário: não quebrar nada

O plano começa por uma **investigação diligente** de tudo o que a mudança pode quebrar ou bagunçar, antes de qualquer
código: roteamento da Vercel com o `vercel.json` novo, service worker (`navigateFallback`, cache do `index.html`), PWA
instalado, `/remocao/`, funções `api/`, modo manutenção, enquadramento automático do mapa, aviso de filtros, detalhe
da escola nas três telas e o fluxo de escolas-sede (`onSelectSchool`). Cada risco encontrado vira verificação explícita
no plano.

## Deixado para quem constrói

- **Verificar a primeira criação do `vercel.json`.** O projeto ainda não tem esse arquivo. Confirmar que ele não quebra
  o que já funciona: recarregar em `/lista` e `/favoritos`, `/remocao/` e as funções `api/`.
- **Cache da resposta da função.** O `index.html` muda a cada publicação (nomes dos arquivos com hash). A resposta não
  pode entregar HTML de uma publicação antiga.
- **Escapar o nome da escola** antes de inserir no HTML (`&`, aspas, `<`).
- **Enquadramento:** a escola em foco tem que prevalecer sobre o enquadramento automático da abertura do mapa
  (`retomarEnquadramento`, `enquadramentoManualRef`).
- **Testes:** e2e com a tag `@ver-no-mapa`: botão na Lista e em Favoritos, foco com filtro ativo, "+1" no aviso, saída
  do foco ao mexer em filtro, link aberto de fora. A função não roda no Vite local: cobrir o núcleo em `api/_lib/` com
  Vitest.
- **Documentação:** atualizar PRD (nova funcionalidade), `ref/DOC.md` (`vercel.json`, nova função, parâmetro `escola`)
  e `CHANGELOG.md`.
