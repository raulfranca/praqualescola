import { describe, expect, it } from "vitest";
import type { AnoTurma, School, Turma } from "@/types/school";
import { nivelDoAno, ordenarTurmas, rotuloAno } from "./schoolTags";
import {
  aplicarVagas,
  contarLivres,
  contarLivresCampanha,
  dataHoraCurta,
  deCampoBrasilia,
  emAtribuicao,
  filtroVagasAtivo,
  fimCurto,
  fimPorExtenso,
  horaBrasilia,
  lerCampanha,
  paraCampoBrasilia,
  temVaga,
  type CampanhaNoAr,
} from "./campanha";

describe("datas do painel no horário de Brasília", () => {
  it("curta com hora", () => {
    expect(dataHoraCurta("2026-11-12T09:00:00Z")).toBe("12/11, 6h");
    expect(dataHoraCurta("2026-11-12T09:30:00Z")).toBe("12/11, 6h30");
  });
  it("ida e volta pelo campo de data e hora", () => {
    expect(paraCampoBrasilia("2026-11-12T09:00:00Z")).toBe("2026-11-12T06:00");
    expect(paraCampoBrasilia("2026-11-13T02:15:00Z")).toBe("2026-11-12T23:15");
    expect(deCampoBrasilia("2026-11-12T06:00")).toBe("2026-11-12T06:00:00-03:00");
    expect(Date.parse(deCampoBrasilia("2026-11-12T06:00")!)).toBe(Date.parse("2026-11-12T09:00:00Z"));
    expect(deCampoBrasilia("")).toBeNull();
    expect(deCampoBrasilia("2026-13-40T99:00")).toBeNull();
  });
});

describe("turmas livres (atribuição ao vivo)", () => {
  const t = (atribuida?: boolean): Turma => ({ ano: "ano1", letra: "A", periodo: "manha", tipo: "desc", atribuida });
  it("conta livres e total", () => {
    expect(contarLivres([t(true), t()])).toEqual({ livres: 1, total: 2 });
    expect(contarLivres([])).toEqual({ livres: 0, total: 0 });
  });
  it("soma sobre a campanha", () => {
    const c = { turmas: { a: [t(true), t()], b: [t(false)] } } as unknown as CampanhaNoAr;
    expect(contarLivresCampanha(c)).toEqual({ livres: 2, total: 3 });
    expect(contarLivresCampanha(null)).toEqual({ livres: 0, total: 0 });
  });
  it("hora em Brasília com minutos", () => {
    expect(horaBrasilia("2026-12-16T13:42:00Z")).toBe("10h42");
    expect(horaBrasilia("2026-12-16T12:05:00Z")).toBe("9h05");
  });
});

describe("fim da campanha no horário de Brasília", () => {
  it("por extenso, com e sem minutos", () => {
    expect(fimPorExtenso("2026-11-13T10:00:00Z")).toBe("13 de novembro, às 7h");
    expect(fimPorExtenso("2026-11-13T10:30:00Z")).toBe("13 de novembro, às 7h30");
    expect(fimPorExtenso("2026-11-14T02:00:00Z")).toBe("13 de novembro, às 23h");
  });
  it("curto", () => {
    expect(fimCurto("2026-11-13T10:00:00Z")).toBe("13/11");
  });
});

const escola = (id: string, extra: Partial<School> = {}): School =>
  ({ id, name: `Escola ${id}`, type: "", address: "", cep: "", phone: "", neighborhood: "", lat: 0, lng: 0, sector: "", polo: "", ...extra }) as School;

const campanha: CampanhaNoAr = {
  id: "c1",
  nome: "Remoção 2027 · 1ª fase",
  descricao: "",
  inicio: "2026-11-12T09:00:00Z",
  fim: "2026-11-13T10:00:00Z",
  fonte: null,
  vagas: { "111": 2, "222": 1 },
  escolas_com_vaga: 2,
  total_vagas: 3,
};

describe("aplicarVagas", () => {
  it("preenche só as escolas cujo INEP está na campanha", () => {
    const r = aplicarVagas([escola("111"), escola("222"), escola("333")], campanha);
    expect(r.map((e) => e.vacancies)).toEqual([2, 1, undefined]);
    expect("vacancies" in r[2]).toBe(false);
  });

  it("sem campanha, nenhuma escola fica com vagas (nem as que tinham)", () => {
    const r = aplicarVagas([escola("111", { vacancies: 5 })], null);
    expect("vacancies" in r[0]).toBe(false);
  });

  it("na atribuição, põe as turmas nas escolas que têm", () => {
    const t1 = { ano: "pre1", letra: "G", periodo: "tarde", tipo: "sede" } as const;
    const atrib: CampanhaNoAr = { ...campanha, vagas: { "111": 1 }, turmas: { "111": [t1] } };
    const r = aplicarVagas([escola("111"), escola("222", { turmas: [t1] })], atrib);
    expect(r[0].turmas).toEqual([t1]);
    expect("turmas" in r[1]).toBe(false);
    expect(emAtribuicao(atrib)).toBe(true);
    expect(emAtribuicao({ ...campanha, turmas: {} })).toBe(false);
    expect(emAtribuicao(campanha)).toBe(false);
    expect(emAtribuicao(null)).toBe(false);
  });
});

describe("rótulos e ordem das turmas", () => {
  it("rótulos do app", () => {
    expect(rotuloAno("pre1")).toBe("Pré 1");
    expect(rotuloAno("ano3")).toBe("3º ano");
    expect(rotuloAno("bercario")).toBe("Berçário");
    expect(nivelDoAno("infantil2")).toBe("creche");
    expect(nivelDoAno("pre2")).toBe("pre");
    expect(nivelDoAno("ano5")).toBe("fundamental");
  });
  it("Sede primeiro, depois ano e letra", () => {
    const t = (ano: AnoTurma, letra: string, tipo: "sede" | "desc"): Turma => ({ ano, letra, periodo: "manha", tipo });
    const r = ordenarTurmas([t("ano1", "A", "desc"), t("ano3", "B", "sede"), t("pre1", "C", "sede"), t("pre1", "A", "sede")]);
    expect(r.map((x) => `${x.ano}${x.letra}`)).toEqual(["pre1A", "pre1C", "ano3B", "ano1A"]);
  });
});

describe("temVaga", () => {
  it("só número positivo é vaga", () => {
    expect(temVaga({ vacancies: 1 })).toBe(true);
    expect(temVaga({ vacancies: 0 })).toBe(false);
    expect(temVaga({ vacancies: -1 })).toBe(false);
    expect(temVaga({})).toBe(false);
  });
});

describe("filtroVagasAtivo", () => {
  it("desligado sem campanha, mesmo que o professor o tenha ligado antes", () => {
    expect(filtroVagasAtivo(true, false)).toBe(false);
    expect(filtroVagasAtivo(true, true)).toBe(true);
    expect(filtroVagasAtivo(false, true)).toBe(false);
  });
});

describe("lerCampanha", () => {
  it("aceita a campanha e recusa o resto", () => {
    expect(lerCampanha({ campanha })).toEqual(campanha);
    expect(lerCampanha({ campanha: null })).toBeNull();
    expect(lerCampanha(null)).toBeNull();
    expect(lerCampanha("<html>")).toBeNull();
    expect(lerCampanha({ campanha: { id: "x", nome: "y" } })).toBeNull();
  });
});
