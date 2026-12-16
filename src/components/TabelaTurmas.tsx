import type { Turma } from "@/types/school";
import { nivelDoAno, ordenarTurmas, rotuloAno } from "@/lib/schoolTags";
import { contarLivres } from "@/lib/campanha";
import { cn } from "@/lib/utils";

/** Selo "3 de 5 livres" (verde) ou "Nenhuma livre" (cinza), no lugar da contagem de vagas. */
export function ContagemLivres({ turmas, className }: { turmas: Turma[]; className?: string }) {
  const { livres, total } = contarLivres(turmas);
  return (
    <span
      className={cn(
        "font-medium rounded whitespace-nowrap flex-shrink-0",
        livres > 0 ? "bg-sucesso-bg text-sucesso-fg" : "bg-muted text-muted-foreground",
        className,
      )}
      data-testid="contagem-livres"
    >
      {livres > 0 ? `${livres} de ${total} ${total === 1 ? "livre" : "livres"}` : "Nenhuma livre"}
    </span>
  );
}

const COR_NIVEL = {
  creche: "bg-nivel-creche",
  pre: "bg-nivel-pre",
  fundamental: "bg-nivel-fundamental",
} as const;

// Bolinha vazada (só contorno) para a turma já atribuída.
const CONTORNO_NIVEL = {
  creche: "border-nivel-creche",
  pre: "border-nivel-pre",
  fundamental: "border-nivel-fundamental",
} as const;

const SELO = "font-label text-[0.65rem] font-semibold";

/** Turmas da atribuição numa tabela: turma, período e situação (LIVRE ou ATRIBUÍDA, conforme a planilha da
 *  Secretaria). A turma atribuída fica riscada, sem sair do lugar. Sede vem primeiro, com o selo SEDE.
 *  `grande` é a versão do detalhe da escola; `curta` encurta ATRIBUÍDA para ATRIB. (cartão estreito de Favoritos). */
export function TabelaTurmas({
  turmas,
  grande = false,
  curta = false,
}: {
  turmas: Turma[];
  grande?: boolean;
  curta?: boolean;
}) {
  const linha = cn(
    "grid items-center",
    grande
      ? "gap-x-2 grid-cols-[8px_1fr_56px_76px]"
      : curta
        ? "gap-x-1 grid-cols-[8px_1fr_44px_48px]"
        : "gap-x-1.5 grid-cols-[8px_1fr_44px_60px]",
  );

  return (
    <div className={cn("bg-secondary rounded-lg", grande ? "px-3 py-1.5" : "px-2.5 py-1")} data-testid="tabela-turmas">
      <div
        className={cn(
          linha,
          "border-b border-border font-label font-semibold text-faint",
          // No cartão estreito de Favoritos, o cabeçalho encolhe para caber em ~200px.
          curta ? "text-[0.6rem]" : "text-[0.65rem] tracking-wide",
          grande ? "h-7" : "h-6",
        )}
      >
        <span />
        <span>TURMA</span>
        <span>PERÍODO</span>
        <span className="text-right">SITUAÇÃO</span>
      </div>
      {ordenarTurmas(turmas).map((t) => {
        const sede = t.tipo === "sede";
        const atribuida = !!t.atribuida;
        const nivel = nivelDoAno(t.ano);
        const riscado = atribuida && "line-through decoration-[1.5px] text-faint";
        return (
          <div
            key={`${t.ano}-${t.letra}-${t.periodo}-${t.tipo}`}
            className={cn(linha, grande ? "h-9 text-[13px]" : "h-6 text-xs")}
            data-testid="linha-turma"
            data-atribuida={atribuida}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                atribuida ? cn("border-[1.5px]", CONTORNO_NIVEL[nivel]) : COR_NIVEL[nivel],
              )}
              aria-hidden
            />
            <span className="flex items-center gap-1 min-w-0 whitespace-nowrap">
              <span
                className={cn(
                  sede ? "font-semibold text-foreground" : "font-medium text-muted-foreground",
                  riscado,
                )}
              >
                {rotuloAno(t.ano)} {t.letra}
              </span>
              {sede && (
                <span className={cn(SELO, "bg-primary text-primary-foreground rounded px-1 py-px leading-none")}>SEDE</span>
              )}
            </span>
            <span className={cn("whitespace-nowrap text-muted-foreground", riscado)}>
              {t.periodo === "manha" ? "manhã" : "tarde"}
            </span>
            <span className="text-right whitespace-nowrap">
              {atribuida ? (
                <span className={cn(SELO, "text-faint")} title="Já tem professor">
                  {curta ? "ATRIB." : "ATRIBUÍDA"}
                </span>
              ) : (
                <span className={cn(SELO, "inline-block bg-sucesso-bg text-sucesso-fg rounded px-1.5 py-px")}>LIVRE</span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
