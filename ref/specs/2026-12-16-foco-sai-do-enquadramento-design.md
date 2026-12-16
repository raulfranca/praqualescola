# Foco da escola termina quando ela sai do enquadramento

**Por quê:** com `/?escola=<INEP>`, o endereço continuava apontando a escola mesmo depois de o professor ir para
outra parte do mapa. O objetivo é não interromper a experiência: enquanto a escola está na tela, ela segue em foco;
quando o professor sai dela, o endereço deixa de dizer que ela está em foco.

**Regra:** depois de um gesto do professor no mapa (arrastar, roda do mouse, pinça, duplo clique), quando o mapa para
(`idle`), se a escola em foco não está dentro de `map.getBounds()`, o foco termina: `?escola=` sai do endereço
(`replace`) e o pino extra (escola escondida pelos filtros) some — já fora da tela.

- Afastar o zoom com a escola ainda visível **não** encerra o foco.
- O foco não volta se o professor arrastar o mapa de volta até a escola.
- "Fora da tela" = área inteira do mapa, sem descontar barras sobrepostas (decisão do agente).
- Movimentos do próprio app (`panTo`/`fitBounds`) não contam: só gesto.

**Abordagens consideradas:** encerrar no primeiro gesto (interrompe quem só ajusta o zoom); encerrar abaixo de um nível
de zoom (esconde o pino de escola ainda visível); **encerrar quando sai do enquadramento (escolhida)**.

**Toca:** `src/components/MapView.tsx` (detecção, callback novo), `src/pages/Index.tsx` (remove o parâmetro),
`ref/PRD.md` 3.2, `CHANGELOG.md`.
