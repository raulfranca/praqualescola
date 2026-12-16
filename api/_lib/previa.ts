// Prévia de link por escola (`/?escola=<INEP>`): os robôs do WhatsApp e das redes não executam
// JavaScript, então o título e a descrição da escola precisam vir no próprio HTML.
// Quem chama é o `middleware.ts` da raiz; aqui fica só o núcleo testável.

export interface EscolaPrevia {
  tipo: string | null;
  nome: string;
  bairro: string | null;
}

const SUFIXO_DESCRICAO = "Veja no mapa das escolas de Pindamonhangaba";

/** Código INEP: exatamente 8 dígitos. Qualquer outra coisa nem chega ao banco. */
export function codigoValido(codigo: string | null | undefined): codigo is string {
  return typeof codigo === "string" && /^\d{8}$/.test(codigo);
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Uma escola pelo código, com a chave pública. `null` se não existe ou se o banco falhou. */
export async function lerEscola(
  url: string,
  chavePublica: string,
  codigo: string,
  fetchFn: typeof fetch = fetch,
): Promise<EscolaPrevia | null> {
  try {
    const resposta = await fetchFn(
      `${url}/rest/v1/escolas?select=tipo,nome,bairro&codigo_inep=eq.${codigo}`,
      { headers: { apikey: chavePublica, "Accept-Profile": "dados_gerais" } },
    );
    if (!resposta.ok) return null;
    const linhas = (await resposta.json()) as Partial<EscolaPrevia>[];
    const escola = Array.isArray(linhas) ? linhas[0] : undefined;
    if (!escola || typeof escola.nome !== "string" || !escola.nome.trim()) return null;
    return { tipo: escola.tipo ?? null, nome: escola.nome, bairro: escola.bairro ?? null };
  } catch {
    return null;
  }
}

export function textosDaPrevia(escola: EscolaPrevia): { titulo: string; descricao: string } {
  const titulo = [escola.tipo, escola.nome].map((t) => t?.trim()).filter(Boolean).join(" ");
  const bairro = escola.bairro?.trim();
  return { titulo, descricao: bairro ? `${bairro} · ${SUFIXO_DESCRICAO}` : SUFIXO_DESCRICAO };
}

/** Troca `<title>` e as metas og/twitter de título e descrição. O resto do HTML fica idêntico. */
export function trocarMetas(html: string, titulo: string, descricao: string): string {
  const t = escaparHtml(titulo);
  const d = escaparHtml(descricao);
  const meta = (chave: string, valor: string) => (texto: string) =>
    texto.replace(
      new RegExp(`(<meta\\s+(?:property|name)="${chave}"\\s+content=")[^"]*(")`),
      // Função como substituto: `$` no nome da escola não é interpretado.
      (_, antes: string, depois: string) => antes + valor + depois,
    );
  return [
    (texto: string) => texto.replace(/<title>[^<]*<\/title>/, () => `<title>${t}</title>`),
    meta("og:title", t),
    meta("twitter:title", t),
    meta("og:description", d),
    meta("twitter:description", d),
  ].reduce((texto, trocar) => trocar(texto), html);
}

/** HTML com a prévia da escola, ou `null` em qualquer caso que deva cair na página padrão. */
export async function montarPrevia(
  html: string,
  codigo: string | null,
  url: string | undefined,
  chavePublica: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<string | null> {
  if (!codigoValido(codigo) || !url || !chavePublica) return null;
  const escola = await lerEscola(url, chavePublica, codigo, fetchFn);
  if (!escola) return null;
  const { titulo, descricao } = textosDaPrevia(escola);
  return trocarMetas(html, titulo, descricao);
}
