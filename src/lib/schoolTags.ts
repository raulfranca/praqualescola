import type { AnoTurma, School, Turma } from "@/types/school";

/** Ordem e rótulo de cada ano, os mesmos das etiquetas de salas. */
const ANOS: Record<AnoTurma, { rotulo: string; nivel: "creche" | "pre" | "fundamental" }> = {
  bercario: { rotulo: "Berçário", nivel: "creche" },
  infantil1: { rotulo: "Inf. 1", nivel: "creche" },
  infantil2: { rotulo: "Inf. 2", nivel: "creche" },
  pre1: { rotulo: "Pré 1", nivel: "pre" },
  pre2: { rotulo: "Pré 2", nivel: "pre" },
  ano1: { rotulo: "1º ano", nivel: "fundamental" },
  ano2: { rotulo: "2º ano", nivel: "fundamental" },
  ano3: { rotulo: "3º ano", nivel: "fundamental" },
  ano4: { rotulo: "4º ano", nivel: "fundamental" },
  ano5: { rotulo: "5º ano", nivel: "fundamental" },
};
const ORDEM_ANOS = Object.keys(ANOS);

/** "Pré 1", "3º ano"… Chave desconhecida aparece como veio. */
export const rotuloAno = (ano: string): string => ANOS[ano as AnoTurma]?.rotulo ?? ano;

/** Nível do ano, para a cor (`--nivel-*`). */
export const nivelDoAno = (ano: string): "creche" | "pre" | "fundamental" =>
  ANOS[ano as AnoTurma]?.nivel ?? "fundamental";

/** Sede primeiro; depois ano (Berçário → 5º) e letra. */
export const ordenarTurmas = (turmas: Turma[]): Turma[] =>
  [...turmas].sort(
    (a, b) =>
      (a.tipo === "sede" ? 0 : 1) - (b.tipo === "sede" ? 0 : 1) ||
      ORDEM_ANOS.indexOf(a.ano) - ORDEM_ANOS.indexOf(b.ano) ||
      a.letra.localeCompare(b.letra),
  );

export interface SchoolTag {
  label: string;
  className: string;
}

/**
 * Gera as tags de níveis escolares com base na lógica exata dos dados
 */
export function getSchoolLevelTags(school: School): SchoolTag[] {
  const tags: SchoolTag[] = [];

  // 1. Berçário
  if (school.bercario && school.bercario > 0) {
    tags.push({
      label: "Berçário",
      className: "bg-nivel-creche-bg text-nivel-creche-fg"
    });
  }

  // 2. Infantil - lógica detalhada
  const hasInfantil1 = school.infantil1 && school.infantil1 > 0;
  const hasInfantil2 = school.infantil2 && school.infantil2 > 0;

  if (hasInfantil1 && hasInfantil2) {
    tags.push({
      label: "Inf. 1 e 2",
      className: "bg-nivel-creche-bg text-nivel-creche-fg"
    });
  } else if (hasInfantil1) {
    tags.push({
      label: "Inf. 1",
      className: "bg-nivel-creche-bg text-nivel-creche-fg"
    });
  } else if (hasInfantil2) {
    tags.push({
      label: "Inf. 2",
      className: "bg-nivel-creche-bg text-nivel-creche-fg"
    });
  }

  // 3. Pré-escola - lógica detalhada
  const hasPre1 = school.pre1 && school.pre1 > 0;
  const hasPre2 = school.pre2 && school.pre2 > 0;

  if (hasPre1 && hasPre2) {
    tags.push({
      label: "Pré 1 e 2",
      className: "bg-nivel-pre-bg text-nivel-pre-fg"
    });
  } else if (hasPre1) {
    tags.push({
      label: "Pré 1",
      className: "bg-nivel-pre-bg text-nivel-pre-fg"
    });
  } else if (hasPre2) {
    tags.push({
      label: "Pré 2",
      className: "bg-nivel-pre-bg text-nivel-pre-fg"
    });
  }

  // 4. Ensino Fundamental - lógica de ranges contínuos
  const anos = [
    { num: 1, has: school.ano1 && school.ano1 > 0 },
    { num: 2, has: school.ano2 && school.ano2 > 0 },
    { num: 3, has: school.ano3 && school.ano3 > 0 },
    { num: 4, has: school.ano4 && school.ano4 > 0 },
    { num: 5, has: school.ano5 && school.ano5 > 0 },
  ];

  const fundamentalTags = getFundamentalTags(anos);
  tags.push(...fundamentalTags);

  return tags;
}

/**
 * Gera tags para o ensino fundamental detectando ranges contínuos
 */
function getFundamentalTags(anos: { num: number; has: boolean }[]): SchoolTag[] {
  const tags: SchoolTag[] = [];
  const className = "bg-nivel-fundamental-bg text-nivel-fundamental-fg";

  // Encontrar blocos contínuos
  let i = 0;
  while (i < anos.length) {
    if (!anos[i].has) {
      i++;
      continue;
    }

    // Início de um bloco
    const start = i;
    let end = i;

    // Encontrar o fim do bloco contínuo
    while (end + 1 < anos.length && anos[end + 1].has) {
      end++;
    }

    // Gerar a tag apropriada
    if (start === end) {
      // Ano único
      tags.push({
        label: `${anos[start].num}º`,
        className
      });
    } else {
      // Range de anos
      tags.push({
        label: `${anos[start].num}º ao ${anos[end].num}º ano`,
        className
      });
    }

    i = end + 1;
  }

  return tags;
}
