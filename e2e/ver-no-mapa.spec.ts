import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures/base";
import { ESCOLAS, interceptarSupabase } from "./fixtures/escolas";

// "Ver no mapa" no detalhe da escola e o endereço próprio `/?escola=<código INEP>`.
// Centro e zoom vêm do mapa exposto só em desenvolvimento (`window.__mapaPqe`, MapView.tsx).

const ABDIAS = ESCOLAS.find((e) => e.codigo_inep === "35073179")!;
const TITULO_ABDIAS = `${ABDIAS.tipo} ${ABDIAS.nome}`;

async function esperarEscolaEmFoco(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const mapa = (window as unknown as { __mapaPqe?: google.maps.Map }).__mapaPqe;
          const centro = mapa?.getCenter();
          return centro ? { lat: centro.lat(), lng: centro.lng(), zoom: mapa!.getZoom() ?? 0 } : null;
        }),
      { timeout: 10_000 },
    )
    .toEqual(
      expect.objectContaining({
        lat: expect.closeTo(ABDIAS.latitude!, 3),
        lng: expect.closeTo(ABDIAS.longitude!, 3),
      }),
    );
  // Espera passar o enquadramento automático (300 ms) e confere que o foco continua
  await page.waitForTimeout(800);
  const estado = await page.evaluate(() => {
    const mapa = (window as unknown as { __mapaPqe: google.maps.Map }).__mapaPqe;
    return { lat: mapa.getCenter()!.lat(), lng: mapa.getCenter()!.lng(), zoom: mapa.getZoom()! };
  });
  expect(Math.abs(estado.lat - ABDIAS.latitude!)).toBeLessThan(0.0005);
  expect(Math.abs(estado.lng - ABDIAS.longitude!)).toBeLessThan(0.0005);
  expect(estado.zoom).toBeGreaterThanOrEqual(16);
}

async function abrirAbdiasNaLista(page: Page) {
  await page.goto("/lista");
  await page.getByRole("heading", { name: TITULO_ABDIAS, exact: true }).click();
  return page.getByRole("dialog", { name: ABDIAS.nome });
}

test("na Lista, os botões ficam na ordem Favoritos · Ver no mapa · Como Chegar? @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  const detalhe = await abrirAbdiasNaLista(page);

  const botoes = await detalhe.getByRole("button").allInnerTexts();
  const ordem = botoes.map((t) => t.trim()).filter((t) => /Favoritos|Ver no mapa|Como Chegar/.test(t));
  expect(ordem).toEqual(["Adicionar aos Favoritos", "Ver no mapa", "Como Chegar?"]);
  await detalhe.getByRole("button", { name: "Ver no mapa" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/ver-no-mapa-botoes-computador.png" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Ver no mapa" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/ver-no-mapa-botoes-celular.png" });
});

test("Ver no mapa a partir da Lista leva ao mapa com a escola em foco, e voltar retorna à Lista @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  const detalhe = await abrirAbdiasNaLista(page);

  await detalhe.getByRole("button", { name: "Ver no mapa" }).click();
  await expect(page).toHaveURL(/\/\?escola=35073179$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await esperarEscolaEmFoco(page);

  await page.goBack();
  await expect(page).toHaveURL(/\/lista$/);
  await expect(page.getByRole("heading", { name: TITULO_ABDIAS, exact: true })).toBeVisible();
});

test("Ver no mapa a partir dos Favoritos @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  const detalhe = await abrirAbdiasNaLista(page);
  await detalhe.getByRole("button", { name: "Adicionar aos Favoritos" }).click();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Favoritos", exact: true }).click();
  await page.getByText(ABDIAS.nome).click();
  await page.getByRole("dialog", { name: ABDIAS.nome }).getByRole("button", { name: "Ver no mapa" }).click();

  await expect(page).toHaveURL(/\/\?escola=35073179$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await esperarEscolaEmFoco(page);
});

test("link de fora com o código abre o mapa na escola, sem o detalhe @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  await page.goto("/?escola=35073179");

  await esperarEscolaEmFoco(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/\?escola=35073179$/);
});

test("código desconhecido abre o mapa normal e sai do endereço @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  await page.goto("/?escola=00000000");

  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page).not.toHaveURL(/escola=/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("no mapa, o detalhe também tem Ver no mapa, e o clique põe a escola em foco @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  await page.goto("/");

  // Abre o detalhe na tela do mapa (pela busca: os marcadores são desenhados no canvas do Google)
  await page.getByRole("searchbox").fill(ABDIAS.nome.slice(0, 6));
  await page.getByRole("button", { name: new RegExp(ABDIAS.nome) }).first().click();
  const detalhe = page.getByRole("dialog", { name: ABDIAS.nome });
  const botoes = (await detalhe.getByRole("button").allInnerTexts())
    .map((t) => t.trim())
    .filter((t) => /Favoritos|Ver no mapa|Como Chegar/.test(t));
  expect(botoes).toEqual(["Adicionar aos Favoritos", "Ver no mapa", "Como Chegar?"]);

  await detalhe.getByRole("button", { name: "Ver no mapa" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/\?escola=35073179$/);
  await esperarEscolaEmFoco(page);
});

// Rótulo do pino (aparece com zoom ≥ 15, e o foco põe zoom ≥ 16)
const pino = (page: Page, nome: string) => page.locator(".marker-label", { hasText: nome });
const aviso = (page: Page) => page.getByText(/^Exibindo \d+ escolas? filtradas?/);

async function esconderPrefeituraNosFiltros(page: Page) {
  await page.getByRole("button", { name: /Filtros/ }).click();
  const gaveta = page.getByRole("dialog", { name: "Filtros" });
  await gaveta.getByRole("checkbox", { name: "Prefeitura" }).click();
  await gaveta.getByRole("button", { name: /^Mostrar/ }).click();
  await expect(gaveta).toHaveCount(0);
}

test("escola escondida pelos filtros aparece no mapa, e o aviso diz + 1; mudar filtro encerra o foco @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  // Favorita a escola (os Favoritos não filtram) e esconde as escolas da Prefeitura no mapa
  const detalhe = await abrirAbdiasNaLista(page);
  await detalhe.getByRole("button", { name: "Adicionar aos Favoritos" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Mapa", exact: true }).click();
  await esconderPrefeituraNosFiltros(page);
  await expect(aviso(page)).not.toContainText("+");

  await page.getByRole("button", { name: "Favoritos", exact: true }).click();
  await page.getByText(ABDIAS.nome).click();
  await page.getByRole("dialog", { name: ABDIAS.nome }).getByRole("button", { name: "Ver no mapa" }).click();

  await expect(page).toHaveURL(/\/\?escola=35073179$/);
  await esperarEscolaEmFoco(page);
  await expect(pino(page, ABDIAS.nome)).toHaveCount(1);
  await expect(aviso(page)).toHaveText(/^Exibindo \d+ escolas? filtradas? \+ 1$/);

  // Mudar um filtro: o foco acaba, o pino extra some e o aviso perde o "+ 1"
  await page.getByRole("button", { name: /Filtros/ }).click();
  const gaveta = page.getByRole("dialog", { name: "Filtros" });
  await gaveta.getByRole("checkbox", { name: "Creche" }).click();
  await gaveta.getByRole("button", { name: /^Mostrar/ }).click();
  await expect(page).not.toHaveURL(/escola=/);
  await expect(aviso(page)).not.toContainText("+");
  await expect(pino(page, ABDIAS.nome)).toHaveCount(0);
});

test("sem filtro ativo, Ver no mapa não mostra aviso de filtro @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  const detalhe = await abrirAbdiasNaLista(page);
  await detalhe.getByRole("button", { name: "Ver no mapa" }).click();

  await esperarEscolaEmFoco(page);
  await expect(aviso(page)).toHaveCount(0);
});

test("abrir e fechar o detalhe da própria escola em foco mantém o foco @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  await page.goto("/?escola=35073179");
  await esperarEscolaEmFoco(page);

  await page.locator(`[title="${ABDIAS.nome}"]`).first().dispatchEvent("click");
  await expect(page.getByRole("dialog", { name: ABDIAS.nome })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/\?escola=35073179$/);
});

test("abrir o detalhe de outra escola encerra o foco @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  await page.goto("/?escola=35234990");
  await expect(pino(page, "CAIC")).toHaveCount(1);

  // Detalhe da própria escola em foco (pelo marcador), depois um dos prédios onde funcionam as turmas
  await page.locator('[title="CAIC"]').first().dispatchEvent("click");
  const detalhe = page.getByRole("dialog", { name: "CAIC" });
  await expect(page).toHaveURL(/\/\?escola=35234990$/);
  await detalhe.getByText("Turmas funcionando em").locator("..").getByRole("button").first().click();
  await expect(page).not.toHaveURL(/escola=/);
});

test("digitar na busca encerra o foco @ver-no-mapa", async ({ page }) => {
  await interceptarSupabase(page);
  await page.goto("/?escola=35073179");
  await esperarEscolaEmFoco(page);

  await page.getByRole("searchbox").fill("Ab");
  await expect(page).not.toHaveURL(/escola=/);
});

test.describe("primeira visita", () => {
  test.use({ tourVisto: false });

  test("link aberto com o tour ainda não visto: ao pular, a escola continua em foco @ver-no-mapa", async ({ page }) => {
    await interceptarSupabase(page);
    await page.goto("/?escola=35073179");

    await page.getByRole("dialog").getByRole("button", { name: "Pular" }).click();
    await esperarEscolaEmFoco(page);
  });
});
