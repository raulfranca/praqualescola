import { Sun, Sunset } from "lucide-react";
import type { Turma } from "@/types/school";
import { nivelDoAno, ordenarTurmas, rotuloAno } from "@/lib/schoolTags";
import { cn } from "@/lib/utils";

const COR_NIVEL = {
  creche: "bg-nivel-creche",
  pre: "bg-nivel-pre",
  fundamental: "bg-nivel-fundamental",
} as const;

/** Turmas da atribuição numa tabela compacta: ano e letra, período e o selo SEDE/DESC. Sede vem primeiro e em
 *  destaque. `grande` é a versão do detalhe da escola, com cabeçalho. */
export function TabelaTurmas({ turmas, grande = false }: { turmas: Turma[]; grande?: boolean }) {
  // A versão compacta cabe no cartão de Favoritos de um celular (~200px de largura útil).
  const linha = cn("grid items-center", grande ? "gap-x-2 grid-cols-[16px_1fr_96px_52px]" : "gap-x-1.5 grid-cols-[8px_1fr_60px_40px]");
  const icone = grande ? "w-4 h-4" : "w-3.5 h-3.5";

  return (
    <div className={cn("bg-secondary rounded-lg", grande ? "px-3 py-1.5" : "px-2.5 py-1")} data-testid="tabela-turmas">
      {grande && (
        <div className={cn(linha, "h-7 border-b border-border font-label text-[0.65rem] font-semibold tracking-wide text-faint")}>
          <span />
          <span>TURMA</span>
          <span>PERÍODO</span>
          <span className="text-right">TIPO</span>
        </div>
      )}
      {ordenarTurmas(turmas).map((t) => {
        const sede = t.tipo === "sede";
        const manha = t.periodo === "manha";
        return (
          <div
            key={`${t.ano}-${t.letra}-${t.periodo}-${t.tipo}`}
            className={cn(linha, grande ? "h-9 text-[13px]" : "h-6 text-xs")}
          >
            <span className={cn("w-2 h-2 rounded-full", COR_NIVEL[nivelDoAno(t.ano)])} aria-hidden />
            <span className={cn("whitespace-nowrap", sede ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>
              {rotuloAno(t.ano)} {t.letra}
            </span>
            <span className="flex items-center gap-1 whitespace-nowrap text-muted-foreground">
              {manha ? <Sun className={icone} aria-hidden /> : <Sunset className={icone} aria-hidden />}
              {manha ? "manhã" : "tarde"}
            </span>
            <span className="text-right">
              {sede ? (
                <span className="inline-block bg-primary text-primary-foreground font-label text-[0.65rem] font-semibold rounded px-1.5 py-px">
                  SEDE
                </span>
              ) : (
                <span className="font-label text-[0.65rem] font-semibold text-faint">DESC</span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
