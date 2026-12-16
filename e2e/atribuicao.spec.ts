import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures/base";
import { ESCOLAS, interceptarSupabase } from "./fixtures/escolas";
import {
  avisoJaVisto,
  CAMPANHA_ATRIBUICAO,
  CAMPANHA_ATRIBUICAO_AO_VIVO,
  interceptarCampanha,
} from "./fixtures/campanha";
import type { CampanhaNoAr } from "../src/lib/campanha";

// Na atribuição, a campanha diz quais turmas cada escola oferece e as etiquetas de salas somem. Com a planilha da
// Secretaria sincronizada, as turmas que já têm professor aparecem riscadas e a contagem passa a ser de livres.

const cartao = (page: Page, inep: string) => {
  const e = ESCOLAS.find((x) => x.codigo_inep === inep)!;
  return page.locator("div.border-b", { has: page.getByRole("heading", { name: `${e.tipo} ${e.nome}`, exact: true }) });
};
const nomeDe = (inep: string) => ESCOLAS.find((x) => x.codigo_inep === inep)!.nome;
const JONAS = "35010839";
const ANIBAL = "35191644";
const ABDIAS = "35073179";

const abrirAtribuicao = async (page: Page, caminho: string, campanha: CampanhaNoAr = CAMPANHA_ATRIBUICAO_AO_VIVO) => {
  await interceptarSupabase(page);
  await interceptarCampanha(page, campanha);
  await avisoJaVisto(page, campanha.id);
  await page.goto(caminho);
};

const linha = (tabela: Locator, turma: string) => tabela.getByTestId("linha-turma").filter({ hasText: turma });

test("na lista, a turma atribuída aparece riscada e o cartão conta as livres @atribuicao", async ({ page }) => {
  await abrirAtribuicao(page, "/lista");

  const jonas = cartao(page, JONAS);
  const tabela = jonas.getByTestId("tabela-turmas");
  await expect(tabela).toBeVisible();
  await expect(tabela).toContainText(/TURMA\s*PERÍODO\s*SITUAÇÃO/);
  // Sede vem primeiro; a ordem não muda ao riscar.
  await expect(tabela).toHaveText(/Pré 1 G\s*SEDE\s*tarde\s*LIVRE\s*1º ano A\s*manhã\s*ATRIBUÍDA/);
  const atribuida = linha(tabela, "1º ano A");
  await expect(atribuida).toHaveAttribute("data-atribuida", "true");
  await expect(atribuida.getByText("1º ano A")).toHaveCSS("text-decoration-line", "line-through");
  await expect(linha(tabela, "Pré 1 G").getByText("Pré 1 G")).not.toHaveCSS("text-decoration-line", "line-through");
  await expect(jonas.getByTestId("contagem-livres")).toHaveText("1 de 2 livres");
  await expect(jonas.getByText("Berçário", { exact: true })).toHaveCount(0);

  // Faixa no topo da lista.
  const faixa = page.getByTestId("resumo-atribuicao");
  await expect(faixa).toContainText(CAMPANHA_ATRIBUICAO.nome);
  await expect(faixa).toContainText("1 de 3 ainda livre.");
  await expect(faixa).toContainText("Atualizado às 10h42");
  await expect(faixa).not.toContainText(/campanha/i);

  await expect(cartao(page, ABDIAS).getByText("Sem vagas")).toBeVisible();
  await expect(cartao(page, ABDIAS).getByTestId("tabela-turmas")).toHaveCount(0);
  await jonas.screenshot({ path: "test-results/atribuicao-cartao.png" });
});

test("escola com todas as turmas atribuídas: 'Nenhuma livre' e some no 'Só escolas com vagas' @atribuicao", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirAtribuicao(page, "/lista");

  const anibal = cartao(page, ANIBAL);
  await expect(anibal.getByTestId("contagem-livres")).toHaveText("Nenhuma livre");

  await page.getByRole("button", { name: /Filtros/ }).click();
  const gaveta = page.getByRole("dialog", { name: "Filtros" });
  await gaveta.getByRole("switch", { name: /Só escolas com vagas/ }).click();
  await gaveta.getByRole("button", { name: /^Mostrar/ }).click();
  await expect(cartao(page, JONAS)).toBeVisible();
  await expect(cartao(page, ANIBAL)).toHaveCount(0);
});

test("sem sincronia com a planilha, não há faixa nem riscos @atribuicao", async ({ page }) => {
  await abrirAtribuicao(page, "/lista", CAMPANHA_ATRIBUICAO);
  const jonas = cartao(page, JONAS);
  await expect(jonas.getByTestId("contagem-livres")).toHaveText("2 de 2 livres");
  await expect(jonas.getByText("ATRIBUÍDA")).toHaveCount(0);
  await expect(page.getByTestId("resumo-atribuicao")).toHaveCount(0);
});

test.describe("no celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("em Favoritos a tabela cabe e o detalhe mostra a situação e a hora da planilha @atribuicao", async ({ page }) => {
    await page.addInitScript((ids) => {
      localStorage.setItem("school-data-version", "supabase");
      localStorage.setItem("school-favorites", JSON.stringify(ids));
    }, [JONAS, ANIBAL]);
    await abrirAtribuicao(page, "/favoritos");

    // Favoritos: tabela compacta, selo curto, nada cortado.
    const tabelas = page.getByTestId("tabela-turmas");
    await expect(tabelas.first()).toContainText("SITUAÇÃO");
    await expect(tabelas.first()).toContainText("ATRIB.");
    await expect(page.getByText("2 vagas")).toHaveCount(0);
    const transborda = await tabelas.evaluateAll((els) =>
      els.flatMap((tabela) => {
        const limite = tabela.getBoundingClientRect().right;
        return [...tabela.querySelectorAll("span")]
          .filter((s) => s.getBoundingClientRect().right > limite + 0.5 || s.scrollWidth > s.clientWidth + 1)
          .map((s) => s.textContent);
      }),
    );
    expect(transborda).toEqual([]);
    await page.screenshot({ path: "test-results/atribuicao-favoritos.png" });

    await page.getByText(nomeDe(JONAS)).click();
    const detalhe = page.getByRole("dialog");
    const tabela = detalhe.getByTestId("tabela-turmas");
    await expect(tabela).toContainText(/TURMA\s*PERÍODO\s*SITUAÇÃO/);
    await expect(tabela).toContainText("ATRIBUÍDA");
    await expect(tabela).toContainText("LIVRE");
    // Período só em texto, sem ícone de sol.
    await expect(tabela.locator("svg")).toHaveCount(0);
    await expect(detalhe.getByTestId("contagem-livres")).toHaveText("1 de 2 livres");
    await expect(detalhe.getByTestId("atualizado-planilha")).toHaveText(
      "Conforme a planilha da Secretaria, atualizado às 10h42",
    );
    await expect(detalhe.getByText("Salas", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Berçário", { exact: true })).toHaveCount(0);
    await page.screenshot({ path: "test-results/atribuicao-detalhe.png" });
  });
});

test("com a tela aberta, a turma atribuída na planilha aparece riscada em até um minuto @atribuicao", async ({ page }) => {
  await page.clock.install();
  await interceptarSupabase(page);
  await avisoJaVisto(page, CAMPANHA_ATRIBUICAO.id);
  let chamadas = 0;
  await page.route(/\/api\/campanha(\?|$)/, (rota) => {
    chamadas += 1;
    const campanha = chamadas === 1 ? CAMPANHA_ATRIBUICAO : CAMPANHA_ATRIBUICAO_AO_VIVO;
    return rota.fulfill({ contentType: "application/json", body: JSON.stringify({ campanha }) });
  });
  await page.goto("/lista");

  const jonas = cartao(page, JONAS);
  await expect(jonas.getByTestId("contagem-livres")).toHaveText("2 de 2 livres");
  await page.clock.runFor(61_000);
  await expect(jonas.getByTestId("contagem-livres")).toHaveText("1 de 2 livres");
  await expect(linha(jonas.getByTestId("tabela-turmas"), "1º ano A")).toHaveAttribute("data-atribuida", "true");
  await expect(page.getByTestId("resumo-atribuicao")).toContainText("Atualizado às 10h42");
});

test("na remoção (sem turmas), o cartão segue com vagas e salas @atribuicao", async ({ page }) => {
  await interceptarSupabase(page);
  await interceptarCampanha(page);
  await avisoJaVisto(page);
  await page.goto("/lista");

  const jonas = cartao(page, JONAS);
  await expect(jonas.getByText("2 vagas")).toBeVisible();
  await expect(jonas.getByText("Berçário", { exact: true })).toBeVisible();
  await expect(page.getByTestId("tabela-turmas")).toHaveCount(0);
});
