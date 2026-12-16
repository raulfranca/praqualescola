import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

// O script do Google Apps Script é JavaScript puro (sem import/export): carregado num contexto isolado,
// as funções declaradas nele viram propriedades do contexto.
const pasta = path.resolve(__dirname);
const codigo = readFileSync(path.join(pasta, "sincronizar-atribuidas.js"), "utf8");
type Linha = { escola: string; ano: string; letra: string; periodo: string; atribuida: boolean };
type Script = {
  lerTurma(t: string): { ano: string; letra: string } | null;
  lerPeriodo(t: string): string | null;
  montarLinhas(v: unknown[][]): { linhas: Linha[]; ignoradas: unknown[] };
  deveDesligar(corpo: string): boolean;
};
const script = {} as Script;
vm.runInNewContext(codigo, script);

const CABECALHO = ["Escola", "Período", "Turma", "Substituição?", "", "Professor Atribuído"];

/** Amostra real da planilha (sem colunas de pessoa) → matriz como o getValues() devolveria. */
function matrizDaAmostra(): { valores: unknown[][]; atribuidas: number } {
  const [, ...linhas] = readFileSync(path.join(pasta, "amostra-planilha.csv"), "utf8").trimEnd().split("\n");
  let atribuidas = 0;
  const corpo = linhas.map((l) => {
    const [escola, periodo, turma, atribuida] = l.split(";");
    if (atribuida === "1") atribuidas++;
    return [escola, periodo, turma, "", "", atribuida === "1" ? "Fulano" : ""];
  });
  return { valores: [["Atribuição - Substituição DESC 2027"], [""], CABECALHO, ...corpo], atribuidas };
}

/** Mesma normalização de pqe_nome_comparavel (banco). */
function nomeComparavel(nome: string): string {
  return nome
    .replace(/\s*-\s*integral\s*$/i, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .toLowerCase()
    .replace(/ª/g, "a")
    .replace(/º/g, "o")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

describe("lerTurma", () => {
  it.each([
    ["BERÇÁRIO A - Integral", "bercario", "A"],
    ["INFANTIL I B", "infantil1", "B"],
    ["INFANTIL l C - Integral", "infantil1", "C"],
    ["INFANTIL II D", "infantil2", "D"],
    ["INFANTIL ll A - INTEGRAL", "infantil2", "A"],
    ["INFANTIL  2 B - Integral", "infantil2", "B"],
    ["INFANTIL II A   ", "infantil2", "A"],
    ["1ª ETAPA PRÉ C", "pre1", "C"],
    ["2ª ETAPA PRÉ A", "pre2", "A"],
    ["Pré 1 B", "pre1", "B"],
    ["3º ANO D", "ano3", "D"],
    [" 2º ANO B", "ano2", "B"],
    ["3º ANO B - Integral", "ano3", "B"],
  ])("%s → %s/%s", (texto, ano, letra) => {
    expect(script.lerTurma(texto)).toEqual({ ano, letra });
  });

  it("devolve null para o que não é turma", () => {
    expect(script.lerTurma("")).toBeNull();
    expect(script.lerTurma("Turma")).toBeNull();
    expect(script.lerTurma("6º ANO A")).toBeNull();
  });
});

describe("lerPeriodo", () => {
  it("lê manhã e tarde", () => {
    expect(script.lerPeriodo("Manhã")).toBe("manha");
    expect(script.lerPeriodo(" tarde ")).toBe("tarde");
    expect(script.lerPeriodo("Noite")).toBeNull();
  });
});

describe("montarLinhas", () => {
  it("acha o cabeçalho pelo conteúdo e as colunas pelo nome", () => {
    const valores = [
      ["título"],
      ["Professor Atribuído", "Turma", "Escola", "Período"],
      ["Maria", "4º ANO B", "Lessa CMEI", "Tarde"],
      ["", "1º ANO A", "", ""], // célula mesclada: herda escola e período
      ["", "", "", ""],
    ];
    expect(script.montarLinhas(valores)).toEqual({
      linhas: [
        { escola: "Lessa CMEI", ano: "ano4", letra: "B", periodo: "tarde", atribuida: true },
        { escola: "Lessa CMEI", ano: "ano1", letra: "A", periodo: "tarde", atribuida: false },
      ],
      ignoradas: [],
    });
  });

  it("nunca envia nome nem matrícula, só o sim/não", () => {
    const { valores } = matrizDaAmostra();
    const { linhas } = script.montarLinhas(valores);
    const texto = JSON.stringify(linhas);
    expect(texto).not.toContain("Fulano");
    for (const l of linhas) expect(Object.keys(l).sort()).toEqual(["ano", "atribuida", "escola", "letra", "periodo"]);
  });

  it("recusa planilha sem o cabeçalho esperado", () => {
    expect(() => script.montarLinhas([["a", "b"]])).toThrow(/Cabeçalho/);
  });

  it("as 154 linhas reais casam 1 a 1 com a carga da atribuição", () => {
    const { valores, atribuidas } = matrizDaAmostra();
    const { linhas, ignoradas } = script.montarLinhas(valores);
    expect(ignoradas).toEqual([]);
    expect(linhas).toHaveLength(154);
    expect(linhas.filter((l) => l.atribuida)).toHaveLength(atribuidas);

    const [, ...carga] = readFileSync(path.resolve(pasta, "..", "2026-12-16-atribuicao-desc-2027.csv"), "utf8")
      .trimEnd()
      .split("\n");
    const chave = (escola: string, ano: string, letra: string, periodo: string) =>
      [nomeComparavel(escola), ano, letra.toUpperCase(), periodo].join("|");
    const daCarga = carga.map((l) => {
      const [campo, , ano, letra, periodo] = l.split(";");
      const nome = campo.startsWith('"') ? campo.slice(1, -1).replace(/""/g, '"') : campo; // aspas do CSV
      return chave(nome, ano, letra, periodo);
    });
    const daPlanilha = linhas.map((l) => chave(l.escola, l.ano, l.letra, l.periodo));
    expect(new Set(daCarga).size).toBe(154);
    expect([...daPlanilha].sort()).toEqual([...daCarga].sort());
  });
});

describe("deveDesligar", () => {
  it("para de vez com campanha encerrada ou senha recusada", () => {
    expect(script.deveDesligar('{"message":"encerrada"}')).toBe(true);
    expect(script.deveDesligar('{"message":"Sincronização recusada."}')).toBe(true);
    expect(script.deveDesligar('{"message":"timeout"}')).toBe(false);
  });
});

describe("risco zero à planilha", () => {
  it("o código não tem nenhum comando que altere planilha", () => {
    const proibidos =
      /\.(set[A-Z]\w*|clear\w*|delete(?!Trigger\b)\w*|insert\w*|append\w*|copyTo|moveTo|sort|remove\w*|add(Editor|Viewer)\w*|create(?!\(\))\w*)\s*\(/g;
    expect(codigo.match(proibidos)).toBeNull();
  });

  it("o manifesto só pede para ver planilhas", () => {
    const manifesto = JSON.parse(readFileSync(path.join(pasta, "appsscript.json"), "utf8"));
    expect(manifesto.oauthScopes).toEqual([
      "https://www.googleapis.com/auth/spreadsheets.readonly",
      "https://www.googleapis.com/auth/script.external_request",
      "https://www.googleapis.com/auth/script.scriptapp",
    ]);
    expect(manifesto.timeZone).toBe("America/Sao_Paulo");
  });
});
