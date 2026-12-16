import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures/base";
import { ESCOLAS, interceptarSupabase } from "./fixtures/escolas";
import { avisoJaVisto, CAMPANHA_ATRIBUICAO, interceptarCampanha } from "./fixtures/campanha";

// Na atribuição, a campanha diz quais turmas cada escola oferece (Sede ou DESC) e as etiquetas de salas somem.

const cartao = (page: Page, inep: string) => {
  const e = ESCOLAS.find((x) => x.codigo_inep === inep)!;
  return page.locator("div.border-b", { has: page.getByRole("heading", { name: `${e.tipo} ${e.nome}`, exact: true }) });
};
const nomeDe = (inep: string) => ESCOLAS.find((x) => x.codigo_inep === inep)!.nome;
const JONAS = "35010839";
const ABDIAS = "35073179";

const abrirAtribuicao = async (page: Page, caminho: string) => {
  await interceptarSupabase(page);
  await interceptarCampanha(page, CAMPANHA_ATRIBUICAO);
  await avisoJaVisto(page, CAMPANHA_ATRIBUICAO.id);
  await page.goto(caminho);
};

test("na lista, o cartão mostra as turmas com Sede e DESC e esconde as salas @atribuicao", async ({ page }) => {
  await abrirAtribuicao(page, "/lista");

  const jonas = cartao(page, JONAS);
  const tabela = jonas.getByTestId("tabela-turmas");
  await expect(tabela).toBeVisible();
  // Sede vem primeiro.
  await expect(tabela).toHaveText(/Pré 1 G\s*tarde\s*SEDE\s*1º ano A\s*manhã\s*DESC/);
  await expect(jonas.getByText("Berçário", { exact: true })).toHaveCount(0);
  await expect(jonas.getByText("2 vagas")).toHaveCount(0);

  await expect(cartao(page, ABDIAS).getByText("Sem vagas")).toBeVisible();
  await expect(cartao(page, ABDIAS).getByTestId("tabela-turmas")).toHaveCount(0);
  await jonas.screenshot({ path: "test-results/atribuicao-cartao.png" });
});

test.describe("no detalhe", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("mostra ano, letra, período e tipo de cada turma, sem a seção Salas @atribuicao", async ({ page }) => {
    await page.addInitScript((ids) => {
      localStorage.setItem("school-data-version", "supabase");
      localStorage.setItem("school-favorites", JSON.stringify(ids));
    }, [JONAS]);
    await abrirAtribuicao(page, "/favoritos");
    // Em Favoritos, a tabela de turmas ocupa o lugar da contagem de vagas.
    await expect(page.getByTestId("tabela-turmas")).toContainText("Pré 1 G");
    await expect(page.getByText("2 vagas")).toHaveCount(0);
    await page.getByText(nomeDe(JONAS)).click();

    const detalhe = page.getByRole("dialog");
    const tabela = detalhe.getByTestId("tabela-turmas");
    await expect(tabela).toContainText("TURMA");
    await expect(tabela).toContainText("Pré 1 G");
    await expect(tabela).toContainText("1º ano A");
    await expect(tabela).toContainText("manhã");
    await expect(detalhe.getByText("Salas", { exact: true })).toHaveCount(0);
    // A tabela já diz quais turmas há: o detalhe não repete a contagem de vagas.
    await expect(detalhe.getByText("2 vagas")).toHaveCount(0);
    // Nem o detalhe nem o cartão de Favoritos por trás mostram as etiquetas de salas.
    await expect(page.getByText("Berçário", { exact: true })).toHaveCount(0);
    await page.screenshot({ path: "test-results/atribuicao-detalhe.png" });
  });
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
