import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { codigoValido, escaparHtml, montarPrevia } from "./previa";

const HTML = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const URL_BANCO = "https://exemplo.supabase.co";
const CHAVE = "chave-publica";

function fetchCom(corpo: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(corpo), { status })) as unknown as typeof fetch;
}

const ISABEL = [{ tipo: "CMEI", nome: "Isabel Pereira da Silva", bairro: "Araretama" }];

describe("montarPrevia", () => {
  it("troca as 5 metas e mantém o resto do HTML idêntico", async () => {
    const fetchFn = fetchCom(ISABEL);
    const html = await montarPrevia(HTML, "35012345", URL_BANCO, CHAVE, fetchFn);
    expect(html).not.toBeNull();
    const titulo = "CMEI Isabel Pereira da Silva";
    const descricao = "Araretama · Veja no mapa das escolas de Pindamonhangaba";
    expect(html).toContain(`<title>${titulo}</title>`);
    expect(html).toContain(`<meta property="og:title" content="${titulo}">`);
    expect(html).toContain(`<meta name="twitter:title" content="${titulo}">`);
    expect(html).toContain(`<meta property="og:description" content="${descricao}">`);
    expect(html).toContain(`<meta name="twitter:description" content="${descricao}">`);

    // Desfazendo as 5 trocas volta exatamente ao original.
    const linhasOriginais = HTML.split("\n");
    const linhasNovas = html!.split("\n");
    expect(linhasNovas).toHaveLength(linhasOriginais.length);
    const diferentes = linhasNovas.filter((l, i) => l !== linhasOriginais[i]);
    expect(diferentes).toHaveLength(5);
    expect(diferentes.every((l) => /<title>|og:title|twitter:title|og:description|twitter:description/.test(l))).toBe(true);

    expect(fetchFn).toHaveBeenCalledWith(
      `${URL_BANCO}/rest/v1/escolas?select=tipo,nome,bairro&codigo_inep=eq.35012345`,
      { headers: { apikey: CHAVE, "Accept-Profile": "dados_gerais" } },
    );
  });

  it("escapa & < > \" ' e não interpreta $ do nome", async () => {
    const html = await montarPrevia(
      HTML,
      "35012345",
      URL_BANCO,
      CHAVE,
      fetchCom([{ tipo: "EM", nome: `Escola "A" & <B> d'Ouro $& $1`, bairro: null }]),
    );
    const titulo = "EM Escola &quot;A&quot; &amp; &lt;B&gt; d&#39;Ouro $&amp; $1";
    expect(html).toContain(`<title>${titulo}</title>`);
    expect(html).toContain(`<meta property="og:title" content="${titulo}">`);
    // Sem bairro: só a segunda parte da descrição.
    expect(html).toContain(`<meta property="og:description" content="Veja no mapa das escolas de Pindamonhangaba">`);
  });

  it.each(["abc", "123", "<script>", "350123456", "", null])("código inválido %s → página padrão, sem consultar o banco", async (codigo) => {
    const fetchFn = fetchCom(ISABEL);
    expect(await montarPrevia(HTML, codigo, URL_BANCO, CHAVE, fetchFn)).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("Supabase com erro 500 → página padrão", async () => {
    expect(await montarPrevia(HTML, "35012345", URL_BANCO, CHAVE, fetchCom({ message: "erro" }, 500))).toBeNull();
  });

  it("rede caindo → página padrão", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("sem rede");
    }) as unknown as typeof fetch;
    expect(await montarPrevia(HTML, "35012345", URL_BANCO, CHAVE, fetchFn)).toBeNull();
  });

  it("escola inexistente → página padrão", async () => {
    expect(await montarPrevia(HTML, "00000000", URL_BANCO, CHAVE, fetchCom([]))).toBeNull();
  });

  it("sem variáveis de ambiente → página padrão", async () => {
    expect(await montarPrevia(HTML, "35012345", undefined, CHAVE, fetchCom(ISABEL))).toBeNull();
    expect(await montarPrevia(HTML, "35012345", URL_BANCO, undefined, fetchCom(ISABEL))).toBeNull();
  });
});

describe("auxiliares", () => {
  it("codigoValido aceita só 8 dígitos", () => {
    expect(codigoValido("35012345")).toBe(true);
    expect(codigoValido("3501234a")).toBe(false);
  });
  it("escaparHtml", () => {
    expect(escaparHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});
