import { json, rpcDoServidor } from "./_lib/admin";
import type { CampanhaNoAr } from "./_lib/campanhas";

export const config = {
  runtime: "edge",
};

// Curto: na atribuição ao vivo o app rebusca a cada minuto e o atraso total aceito é ~2 min.
const CACHE = "public, s-maxage=30, stale-while-revalidate=30";

const resposta = (campanha: CampanhaNoAr | null) => {
  const r = json({ campanha });
  r.headers.set("Cache-Control", CACHE);
  return r;
};

/** GET → `{ campanha }`: a campanha no ar ou `null`. Qualquer falha também vira `null`: o app abre sem campanha. */
export default async function handler(req: Request) {
  if (req.method !== "GET") return json({ erro: "Use GET" }, 405);
  const rpc = rpcDoServidor();
  if (!rpc) return resposta(null);
  try {
    return resposta(await rpc<CampanhaNoAr | null>("pqe_campanha_no_ar"));
  } catch (erro) {
    console.error("Campanha indisponível:", erro);
    return resposta(null);
  }
}
