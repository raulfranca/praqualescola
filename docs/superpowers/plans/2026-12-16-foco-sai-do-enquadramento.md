# Foco sai do enquadramento — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** a escola em foco (`/?escola=<INEP>`) deixa de estar em foco quando, depois de um gesto do professor, ela fica fora da área visível do mapa.

**Architecture:** o `MapView` já detecta gestos (`marcarEnquadramentoManual`). Um ref novo marca "houve gesto"; no `onIdle` do `GoogleMap`, se houve gesto e a escola em foco não está em `map.getBounds()`, chama a prop nova `onFocoForaDoEnquadramento`. O `Index` responde com o `encerrarFoco` que já existe.

**Tech Stack:** React, `@react-google-maps/api`.

**Spec:** `ref/specs/2026-12-16-foco-sai-do-enquadramento-design.md`

## Global Constraints

- Fora de `/plano`: sem portão nem e2e (AGENTS.md, *Teste de interface*). Verificação = tipos + conferência do usuário no preview.
- Só gesto conta; `panTo`/`fitBounds`/`setZoom` do app não encerram o foco.
- Escola ainda dentro de `getBounds()` (mesmo pequena, zoom afastado) continua em foco.

## Review Focus

- Gesto que começa durante a animação do `panTo` inicial: o `idle` seguinte avalia a posição final; se a escola continua visível, nada muda.
- Arrastar e soltar com a escola ainda na tela: foco mantido.
- Foco já encerrado: `focoRef.current` é `null`, o `idle` não faz nada.
- Novo foco ("Ver no mapa") depois de gestos antigos: o flag de gesto é zerado a cada `idle`, então o `panTo` do novo foco não é avaliado como gesto.
- `getBounds()` indefinido (mapa ainda sem tamanho): não encerra.

---

### Task 1: Encerrar o foco quando a escola sai da tela

**Files:**
- Modify: `src/components/MapView.tsx` (props, `marcarEnquadramentoManual`, `<GoogleMap onIdle>`)
- Modify: `src/pages/Index.tsx:353-363` (passa a prop)
- Modify: `ref/PRD.md` (seção 3.2, linha "Escola em foco"), `CHANGELOG.md` (`[Unreleased]`)

**Interfaces:**
- Produces: `MapViewProps.onFocoForaDoEnquadramento?: () => void`

- [ ] **Step 1:** em `MapView`, `const gestoDesdeUltimaParadaRef = useRef(false)`; `marcarEnquadramentoManual` passa a pô-lo em `true`.
- [ ] **Step 2:** `onIdle` no `<GoogleMap>`: se o flag é `true`, zera; se `focoRef.current` existe e `mapRef.current.getBounds()` existe e `!bounds.contains({lat, lng})` da escola → `onFocoForaDoEnquadramento?.()`. Callback via ref (padrão `focoRef`) para não recriar handlers.
- [ ] **Step 3:** `Index` passa `onFocoForaDoEnquadramento={encerrarFoco}`.
- [ ] **Step 4:** PRD 3.2: "O foco acaba ao escolher outra escola, mudar a busca, mudar os filtros ou quando o professor move o mapa e a escola sai da tela; …". CHANGELOG `[Unreleased]` › Alterado: o endereço da escola sai quando o professor leva o mapa para longe dela.
- [ ] **Step 5:** `npx tsc --noEmit -p tsconfig.app.json` → sem erros.
- [ ] **Step 6:** usuário confere no preview: link da escola → afastar zoom (endereço mantém) → arrastar até a escola sumir (endereço volta a `/`). Commit é do usuário.
