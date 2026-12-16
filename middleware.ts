// Routing Middleware da Vercel: roda antes do arquivo estático e do cache, só em `/`.
// Com `?escola=<INEP>` válido, devolve o `index.html` do app com título e descrição da escola,
// para a prévia do link no WhatsApp e nas redes. Qualquer outro caso segue para a página padrão.
// Rewrite do `vercel.json` não serve aqui: em `/` o `index.html` estático vence os rewrites.
import { next } from "@vercel/functions/middleware";
import { codigoValido, montarPrevia } from "./api/_lib/previa";

export const config = { matcher: "/" };

export default async function middleware(req: Request) {
  const codigo = new URL(req.url).searchParams.get("escola");
  if (!codigoValido(codigo)) return next();

  try {
    const pagina = await fetch(new URL("/index.html", req.url));
    if (!pagina.ok) return next();
    const html = await montarPrevia(
      await pagina.text(),
      codigo,
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    );
    if (!html) return next();
    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch {
    return next();
  }
}
