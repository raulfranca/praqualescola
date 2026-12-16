import { Filter } from "lucide-react";
import { textoAvisoFiltro } from "@/lib/avisoFiltro";

interface FilterToastProps {
  schoolCount: number;
  hasActiveFilters: boolean;
  /** Escolas mostradas fora dos filtros (a escola em foco por "Ver no mapa") */
  acrescentadas?: number;
}

export const FilterToast = ({ schoolCount, hasActiveFilters, acrescentadas = 0 }: FilterToastProps) => {
  if (!hasActiveFilters) {
    return null;
  }

  return (
    <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-8 left-1/2 -translate-x-1/2 z-40 pointer-events-none animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="bg-foreground/85 text-background text-xs px-4 py-2 rounded-full shadow-floating backdrop-blur-sm flex items-center gap-2">
        <Filter className="w-3.5 h-3.5" strokeWidth={1.75} />
        <span>{textoAvisoFiltro(schoolCount, acrescentadas)}</span>
      </div>
    </div>
  );
};
