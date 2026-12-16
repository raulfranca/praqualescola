# Atribuição de classes: turmas no lugar do número de vagas

Data: 2026-12-16 · Prazo: a atribuição (Sede e DESC) acontece hoje e fecha às **18h**.

## Intenção

Na remoção, a campanha dizia só **quantas** vagas cada escola tinha. Na atribuição, o professor precisa ver **quais
turmas** estão sendo oferecidas (ano, letra e período), e se cada uma é **Sede** (quem escolhe passa a ter sede naquela
escola) ou **DESC** (docente efetivo sem classe: substituição numa sala cujo titular está afastado). Para o professor
as duas funcionam igual; a Sede só precisa se destacar visualmente da DESC.

## Objetivos

- Detalhe da escola mostra cada turma oferecida: **ano, letra e período**, com Sede destacada de DESC.
- Cartão da lista mostra as turmas, na lógica das etiquetas, sem esconder a informação atrás de cliques.
- A lista de DESC entra no banco quando chegar, sem publicar o app de novo.

## Fora do escopo

- **Filtro por ano** (Pré 1, Pré 2...): fica para depois.
- **Marcador do mapa**: não muda; continua com o número de vagas (agora = número de turmas). O mapa fica limpo.
- "Integral" não aparece: para o professor não faz diferença.
- Painel `/admin`: continua mostrando só o número de vagas por escola.

## Antiobjetivos

- Poluir o cartão da lista ou o detalhe a ponto de esconder o nome e a distância.
- Exigir abrir/expandir algo para ver as turmas.
- A palavra "campanha" em texto que o professor vê (PRD 3.7).

## Abordagens consideradas

- **A. Coluna `turmas` (jsonb) em `campanha_vagas`** — escolhida pelo usuário. `vagas` continua sendo o número
  (= quantidade de turmas), então mapa, filtro "Só escolas com vagas", ordenação, Favoritos e aviso de abertura seguem
  sem mudança. Menor mudança que resolve hoje.
- **B. Tabela própria `campanha_turmas`**: mais organizada, mas tabela nova, permissões e junção a testar com o relógio
  correndo; o filtro futuro roda no aparelho, então A já basta.
- **Descartada: turmas no código do app**: cada lista nova (a de DESC) exigiria publicar.

## Desenho

**Dados.** `praqualescola.campanha_vagas.turmas jsonb null`: lista de `{ "ano", "letra", "periodo", "tipo" }`.
- `ano`: chave do app — `bercario`, `infantil1`, `infantil2`, `pre1`, `pre2`, `ano1`…`ano5`.
- `letra`: "A", "B"…; `periodo`: `manha` | `tarde`; `tipo`: `sede` | `desc`.
- `vagas` = quantidade de turmas da escola (Sede + DESC).
- Campanha de remoção: `turmas` nulo → app se comporta como hoje.

**Servidor.** `pqe_campanha_no_ar()` passa a devolver também `turmas` (`{ inep: [...] }`, só escolas que têm);
`api/_lib/campanhas.ts` e `src/lib/campanha.ts` ganham o campo; `aplicarVagas` põe `turmas` na escola.

**Tela.** Rótulos sempre os do app (Berçário, Inf. 1, Inf. 2, Pré 1, Pré 2, 1º ano…), com as cores de nível do
design system. Detalhe: ano + letra + período em cada turma. Cartão da lista: turmas pela lógica das etiquetas. A forma
exata (etiqueta, linha, agrupamento) e o destaque da Sede saem dos **artboards**: 3 opções com os dados reais da ata.

**Carga.** Manual (o `gerar-carga.py` é do formato de remoção): PDF guardado em `ref/documentos/2026/`, linhas
extraídas, nomes casados com `codigo_inep` (dúvidas ao usuário de uma vez), `.csv` + `.sql` em `db/campanhas/`.
Mapeamento: "BERÇÁRIO"→`bercario`, "INFANTIL I/II"→`infantil1/2`, "1ª/2ª ETAPA PRÉ"→`pre1/2`, "Nº ANO"→`anoN`;
"- Integral" descartado. Fonte de hoje: *Ata Fixação Sede 3ª Fase 16-12-26* (26 turmas, 15 escolas, todas Sede).
DESC entra depois na mesma campanha, regravando a lista completa de cada escola. Fim: hoje, 18h (-03). Nasce
desligada; o usuário liga pelo `/admin`.

## Ordem

1. Artboards (3 opções) com os dados reais.
2. Migration + carga de Sede (desligada) — em paralelo à escolha.
3. Construir a opção escolhida no detalhe e no cartão da lista; testes.
4. Usuário publica e liga a campanha.

## Decisões minhas (conferir)

- A presença de `turmas` define o modo "atribuição"; sem coluna `tipo` na campanha.
- Textos de contagem ("2 vagas", "vagas no total", Favoritos) continuam falando em **vagas**.
- Nome da campanha: "Atribuição de classes 2027".
- Ordem das turmas: por ano (Berçário → 5º), depois letra.
