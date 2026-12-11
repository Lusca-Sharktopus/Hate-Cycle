// O que só a HOME decide além das atualizações e dos destaques (que moram em atualizacoes.ts e obras.ts).
//
// De onde vem no build.py: a chamada para a página Sobre, no fim da home (linhas ~749 e ~760).
import type { Lang } from "./config";

/**
 * T17j (pedido do autor, 21/10/2026): a home mostra no máximo 4 histórias (as 4 primeiras de destaquesDaHome(), que continua escolhendo
 * 5 como o build.py) e, no lugar de rolar até o fim, a seta da direita é o link "Ver todas as histórias" (src/components/Carrossel.astro).
 */
export const HISTORIAS_NA_HOME = 4;

/** A página "project" (content/pages/project) publicada no idioma, com o que a home usa dela. */
export interface PaginaParaChamada {
  data: { title?: string | undefined; summary?: string | undefined; _origem: { slug: string; lang: Lang } };
}

/**
 * A chamada "Sobre" no fim da home: título e resumo da página `project`, e o botão leva a /<idioma>/about/.
 * Sem a página `project` publicada naquele idioma, a seção não existe (null).
 */
export function chamadaSobre(paginas: readonly PaginaParaChamada[], lang: Lang): { titulo: string; resumo: string; url: string } | null {
  const p = paginas.find((x) => x.data._origem.slug === "project");
  if (!p) return null;
  return { titulo: p.data.title || p.data._origem.slug, resumo: p.data.summary ?? "", url: `/${lang}/about/` };
}

// ───────────── Modelo F (11/12/2026): "Continuar lendo" ─────────────

/** O que o cartão "Continuar lendo" da home mostra de um capítulo (o script lê o marca-página guardado e escolhe o mais recente). */
export interface CapituloParaContinuar {
  /** Título da obra. */
  obra: string;
  /** Título do capítulo ("" sem título). */
  capitulo: string;
  /** Capa (ou logo) da obra, relativa a static/; "" = sem imagem. */
  imagem: string;
  url: string;
}

/**
 * Os capítulos listados de todas as obras do idioma, pelo ID do marca-página (= o dos comentários, "works/<obra>/<capítulo>").
 * Recebe as funções de fora (o título da obra e a imagem do cartão) para não depender de obras.ts aqui.
 */
export function capitulosParaContinuar<O, C extends { data: { title?: string | undefined; _origem: { obra: string; capitulo: string; lang: string } } }>(
  obras: readonly O[],
  capitulosDe: (o: O) => { listados: readonly C[] },
  tituloDe: (o: O) => string,
  imagemDe: (o: O) => string,
): Record<string, CapituloParaContinuar> {
  const saida: Record<string, CapituloParaContinuar> = {};
  for (const o of obras) {
    for (const c of capitulosDe(o).listados) {
      const g = c.data._origem;
      saida[`works/${g.obra}/${g.capitulo}`] = { obra: tituloDe(o), capitulo: c.data.title ?? "", imagem: imagemDe(o), url: `/${g.lang}/works/${g.obra}/${g.capitulo}/` };
    }
  }
  return saida;
}
