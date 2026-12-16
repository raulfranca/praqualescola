/** Ano de uma turma: mesmas chaves das salas da escola. */
export type AnoTurma =
  | "bercario"
  | "infantil1"
  | "infantil2"
  | "pre1"
  | "pre2"
  | "ano1"
  | "ano2"
  | "ano3"
  | "ano4"
  | "ano5";

/** Turma oferecida numa campanha de atribuição. Sede: quem escolhe fixa sede na escola; DESC: substituição. */
export interface Turma {
  ano: AnoTurma;
  letra: string;
  periodo: "manha" | "tarde";
  tipo: "sede" | "desc";
  /** Já tem professor, conforme a planilha da Secretaria. */
  atribuida?: boolean;
}

export interface School {
  id: string;
  type: string;
  name: string;
  address: string;
  cep: string;
  phone: string;
  extension?: string;
  neighborhood: string;
  lat: number;
  lng: number;
  sector: string;
  polo: string;
  outsourced?: string;
  bercario?: number;
  infantil1?: number;
  infantil2?: number;
  pre1?: number;
  pre2?: number;
  ano1?: number;
  ano2?: number;
  ano3?: number;
  ano4?: number;
  ano5?: number;
  vacancies?: number;
  /** Turmas oferecidas na campanha de atribuição no ar (só as escolas que têm). */
  turmas?: Turma[];
  durationInMinutes?: number;
  /** Escola em funcionamento no cadastro da SME (o CAIC está inativo). */
  active?: boolean;
  /** Códigos INEP dos prédios onde funcionam turmas desta escola, além do próprio. */
  hostedAt?: string[];
}
