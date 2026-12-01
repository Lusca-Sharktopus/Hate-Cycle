// /pt/paginas.json e /en/paginas.json (01/12/2026, pedido do autor): o título e o endereço de cada página que tem comentários, pelo ID
// da conversa (works/<obra>/<capítulo>, news/<pasta>, iguais nos dois idiomas). Quem usa: o sino da janela da conta, para escrever
// "Fulano respondeu seu comentário em <título>" (src/scripts/conta/novidades.ts), e a função do Supabase que manda as notificações de
// comentário (supabase/functions/avisar-comentario/), que lê este arquivo do site no ar (página fora daqui = sem notificação do
// navegador; o aviso continua no sino). Formato: regrasDasNovidades.ts → lerPaginas().
import type { APIRoute, GetStaticPaths } from "astro";
import { paginasDosCapitulos } from "../../lib/capitulos";
import { langs, type Lang } from "../../lib/config";
import { dadosDoIdioma } from "../../lib/conteudo";
import { ordenarNoticias, paginasDasNoticias } from "../../lib/noticias";
import type { PaginaComComentarios } from "../../scripts/conta/regrasDasNovidades";

export const getStaticPaths = (() => langs.map((lang) => ({ params: { lang } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const lang = params["lang"] as Lang;
  const dados = await dadosDoIdioma(lang);
  const paginas: Record<string, PaginaComComentarios> = {};
  for (const obra of dados.obras) {
    for (const p of paginasDosCapitulos(obra, lang, dados.capitulosDe(obra))) {
      // capítulo oculto (unlisted, "só por link") fica de fora, como no sitemap: o título e o endereço dele não viram públicos aqui
      if (p.idDosComentarios && !p.oculto) paginas[p.idDosComentarios] = { titulo: p.tituloDaPagina, url: p.url };
    }
  }
  for (const p of paginasDasNoticias(ordenarNoticias(dados.noticias), lang)) {
    if (p.idDosComentarios) paginas[p.idDosComentarios] = { titulo: p.titulo, url: p.url };
  }
  return new Response(JSON.stringify(paginas), { headers: { "Content-Type": "application/json; charset=utf-8" } });
};
