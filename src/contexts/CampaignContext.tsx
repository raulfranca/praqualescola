import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { lerCampanha, type CampanhaNoAr } from "@/lib/campanha";

interface CampaignContextType {
  /** Campanha no ar, ou `null` sem campanha, com erro ou enquanto carrega. */
  campanha: CampanhaNoAr | null;
  isActive: boolean;
}

const CampaignContext = createContext<CampaignContextType>({ campanha: null, isActive: false });

/** Intervalo de rebusca com a tela aberta: a atribuição ao vivo risca as turmas em ~1 min. */
export const INTERVALO_CAMPANHA_MS = 60_000;

/** Busca `/api/campanha` ao abrir o app, sem bloquear a tela, e de novo a cada minuto enquanto a tela está
 *  visível (e ao voltar a ficar visível). Falha de rede mantém a campanha que já estava na tela. */
export function CampaignProvider({ children }: { children: ReactNode }) {
  const [campanha, setCampanha] = useState<CampanhaNoAr | null>(null);

  useEffect(() => {
    let vivo = true;
    let ultima = "";
    const buscar = () => {
      fetch("/api/campanha", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((corpo) => {
          const nova = lerCampanha(corpo);
          const chave = JSON.stringify(nova);
          // Só re-renderiza o app quando algo mudou.
          if (vivo && chave !== ultima) {
            ultima = chave;
            setCampanha(nova);
          }
        })
        .catch(() => {
          // Sem rede ou sem /api (vite local): fica o que já estava (nada, na primeira vez).
        });
    };
    buscar();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") buscar();
    }, INTERVALO_CAMPANHA_MS);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") buscar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);

  return (
    <CampaignContext.Provider value={{ campanha, isActive: campanha !== null }}>{children}</CampaignContext.Provider>
  );
}

export const useCampaign = (): CampaignContextType => useContext(CampaignContext);
