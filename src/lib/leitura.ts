// O LEITOR DE CAPÍTULOS: tudo o que a página de um capítulo mostra (/pt/works/<obra>/<capítulo>/), já decidido.
//
// Funções puras: recebem a obra, os capítulos (com o HTML do texto já pronto em `rendered.html`) e as "ferramentas"
// que dependem de fora (o glob de static/ para os quadrinhos, a seção de comentários), e devolvem dados. Quem desenha é
// src/components/Leitor.astro, sem decidir nada. Quem chama é a rota src/pages/[lang]/works/[obra]/[capitulo]/index.astro
// (e o teste tests/leitor.test.ts, com sites inventados).
//
// De onde vem no build.py: o laço dos capítulos dentro do build(), linhas ~788–828 (cabeçalho com logo/título/data,
// prosa/quadrinho/vídeo, pager, aviso de rascunho, comentários, título da aba, noindex dos `unlisted`), e pager(),
// arrow(), draft_banner() (~600–613). O que já era regra de capítulo (título, número, anterior/próximo, "voltar à obra",
// ID dos comentários) continua em src/lib/capitulos.ts (paginasDosCapitulos, T10) e é reaproveitado aqui.
import { alternativasDoCapitulo, type Alternativas } from "./alternativas";
import { numeroDoCapitulo, tituloDoCapitulo } from "./capitulos";
import { paginasDosCapitulos, tipoDaObra, type CapituloDeLeitura, type PaginaDoCapitulo, type Vizinho } from "./capitulos";
import type { SecaoDeComentarios } from "./comentarios";
import { langs, t, tk, type Lang, type Translatable } from "./config";
import { pyStrip } from "./frontmatter";
import { capaDaObra, logoDaObra, ROTULOS_DE_MIDIA, tituloDaObra, urlDaObra, urlDoCapitulo, type ObraComDados } from "./obras";
import { folheadorDoCapitulo, type Folheador } from "./folheador";
import { janelaDoJogo, type JanelaDoJogo } from "./jogo";
import { paginasDoQuadrinho } from "./quadrinhos";
import { cortarTitulo } from "./titulos";

/** Uma obra, com o que o leitor lê do work.json além do que as regras da T10 já leem. */
export interface ObraParaLer extends ObraComDados {
  data: ObraComDados["data"] & {
    reading_font?: string | undefined;
    /** (28/10) o aviso sob o título de todo capítulo (ex.: {"en": "Turn Close Captions on!"}). Ver avisoDoCapitulo(). */
    chapter_note?: Translatable | undefined;
    /** T17d: o leitor página a página dos quadrinhos (uma runa por página). Ver src/lib/folheador.ts. */
    page_runes?: readonly string[] | undefined;
    /** T17d: a página de jogo (janela da demo e botão da Steam). Ver src/lib/jogo.ts. */
    game?: { demo?: string | undefined; steam?: string | undefined } | undefined;
  };
}

/** Um capítulo, com o texto e o que só o leitor usa (páginas de quadrinho). */
export interface CapituloParaLer extends CapituloDeLeitura {
  data: CapituloDeLeitura["data"] & { pages?: readonly string[] | undefined; pages_glob?: string | undefined; page_dots?: boolean | undefined };
  /** O Markdown cru (o build.py só mostra o texto se ele tiver algo além de espaços). */
  body?: string | undefined;
  /** O HTML do texto, feito pelo carregador (src/lib/leitor.ts → corpos.ts → markdown.ts), sem versalete. */
  rendered?: { html?: string | undefined } | undefined;
}

// ───────────── as peças da página ─────────────

/**
 * Um lado do pager (anterior ou próximo). `titulo` já vem CORTADO (cortarTitulo, 40 caracteres: pedido do autor, 16/10/2026);
 * se foi cortado, `completo` leva o título inteiro e o rótulo para leitor de tela ("Anterior: título inteiro"), que vão no
 * `title` (dica do mouse) e no `aria-label` do link. null = não foi cortado, nada a acrescentar.
 */
export interface LadoDoPaginador {
  url: string;
  titulo: string;
  completo: { titulo: string; rotulo: string } | null;
}

/** Anterior / próximo / "voltar" — a barra pager() do build.py. Também serve às notícias (T13). */
export interface Paginador {
  anterior: LadoDoPaginador | null;
  proximo: LadoDoPaginador | null;
  /** O botão do meio ("Voltar à obra", "Todas as notícias"); null = não tem. */
  meio: { url: string; rotulo: string } | null;
  /** "Anterior" e "Próximo" no idioma da página. */
  rotuloAnterior: string;
  rotuloProximo: string;
}

/** Botão redondo ao lado do vídeo (Luz & Sangue). null = o lugar fica vazio (invisível), para o vídeo não sair do centro. */
export interface BotaoLateral {
  url: string;
  /** "Anterior: Episódio 1" (vira title e aria-label). */
  rotulo: string;
}

export interface CabecalhoDoCapitulo {
  /** A logo da obra (relativa a static/) e o texto alternativo; null = a obra não tem logo. */
  logo: { arquivo: string; alt: string } | null;
  /** A logo vira link para a página da obra (nunca em obra de capítulo único). */
  linkDaLogo: string | null;
  /** O <h1>: o título do capítulo (em obra de capítulo único, o da obra). */
  titulo: string;
  /** "sr-only" (só para leitores de tela) quando a logo já mostra o título: obra de capítulo único com logo. */
  classeDoTitulo: "chapter-title" | "sr-only";
  /** A data sob o título (nunca em obra de capítulo único). Desde 28/10 (pedido do autor: "retire as datas de debaixo dos nomes dos
   *  capítulos") o componente NÃO a desenha; fica aqui porque as regras de data continuam provadas contra o Python (tests/regras.test.ts). */
  data: { iso: string; texto: string } | null;
  /** (28/10) O aviso sob o título, no lugar onde ficava a data: `chapter_note` do work.json, só no idioma escrito ("Turn Close Captions on!"
   *  em Luz & Sangue e O Pêndulo, só em inglês). null = sem aviso. */
  aviso: string | null;
  /** Modelo F (11/12/2026, pedido do autor): o ano e o tipo de história sob a logo ("2025 · Conto"); "" = nada a mostrar. */
  meta: string;
  /** Modelo F: a capa da obra no topo dos capítulos de TEXTO (as outras histórias ficam só com a logo); null = sem capa no topo. */
  capa: string | null;
}

/** Modelo F: um episódio da lista de episódios (obras em vídeo). */
export interface EpisodioDaLista {
  url: string;
  titulo: string;
  /** "Episódio 2" */
  rotulo: string;
  /** O vídeo do YouTube (a miniatura vem de lá); "" = sem vídeo. */
  youtube: string;
  /** O ID do marca-página/comentários: works/<obra>/<pasta>. */
  id: string;
  atual: boolean;
}

export type ConteudoDoCapitulo =
  /** Texto: a "folha" com o título, uma linha fina, o texto (fonte de leitura da obra) e o pager. */
  | { formato: "prose"; fonteTimes: boolean; nota: string; paginador: Paginador | null; jogo: JanelaDoJogo | null }
  /** Vídeo do YouTube (com setas ao lado quando há episódio anterior/próximo), a nota do autor e o "voltar". */
  | { formato: "video"; youtube: string; tituloDoVideo: string; lados: { anterior: BotaoLateral | null; proximo: BotaoLateral | null } | null; nota: string; paginador: Paginador | null }
  /** Quadrinho: as páginas (imagens) entre dois pagers, e a nota do autor. */
  | { formato: "comic"; paginas: { arquivo: string; alt: string }[]; nota: string; paginador: Paginador | null; folheador: Folheador | null };

/** Tudo de uma página de capítulo. */
export interface LeituraDoCapitulo {
  lang: Lang;
  url: string;
  /** Nome da pasta do capítulo ("01"): o [capitulo] do endereço. */
  pasta: string;
  /** Para o <head> (BaseLayout): título da aba, descrição, imagem, noindex, a mesma página nos outros idiomas e a classe do <body>. */
  tituloDaPagina: string;
  descricao: string;
  imagem: string;
  noindex: boolean;
  /** O mesmo capítulo em cada idioma — o alt_c do build.py: só capítulos LISTADOS contam, e o idioma em que ele não existe
   *  (ou é `unlisted`) vale null, INCLUSIVE o próprio: por isso a página de um capítulo `unlisted` não tem hreflang nenhum. */
  alternativas: Partial<Record<Lang, string | null>>;
  /** "reader reader-<kind>": sem a "folha" de papel no <main> (o leitor tem as suas). */
  classeDoCorpo: string;
  /** "Rascunho — só aparece na prévia" (só existe na prévia); null = não é rascunho. */
  avisoDeRascunho: string | null;
  cabecalho: CabecalhoDoCapitulo;
  conteudo: ConteudoDoCapitulo;
  /** Modelo F (11/12/2026): o título da obra (barra de leitura) e "Episódio 2" / "Capítulo 1" (null em obra de capítulo único). */
  tituloDaObra: string;
  rotuloDoNumero: string | null;
  /** Modelo F: a lista de episódios das obras em vídeo (embaixo do vídeo e na barra), na ordem; vazia nos outros formatos. */
  episodios: EpisodioDaLista[];
  /** A seção de comentários (src/lib/comentarios.ts); null = nenhuma (a caixinha de baixo fica vazia, como no site atual). */
  comentarios: SecaoDeComentarios | null;
  /** O texto do autor tem uma carta que vira (.flip-card)? Então a página leva o script dela. */
  temCartaQueVira: boolean;
  /** O texto do autor tem posts incorporados com botões para alternar (.embed-alt)? Então leva o script deles. */
  temPostsAlternados: boolean;
}

/** O que vem de fora das regras. */
export interface FerramentasDaLeitura {
  /** sorted(STATIC.glob(padrao), key=natural(nome)): src/lib/quadrinhos.ts → arquivosDoGlob. */
  glob: (padrao: string) => string[];
  /** A seção de comentários de uma página (o ID é null quando o capítulo tem `comments: false`). */
  comentarios: (lang: Lang, idDaPagina: string | null) => SecaoDeComentarios | null;
}

// ───────────── as regras ─────────────

/** Uma classe (palavra inteira) aparece em algum class="…" do HTML? (o site.js procura por seletor de classe na página toda) */
export function usaClasse(html: string, classe: string): boolean {
  const re = /\bclass\s*=\s*("([^"]*)"|'([^']*)'|([^\s>"']+))/gi;
  for (const m of html.matchAll(re)) {
    const valor = m[2] ?? m[3] ?? m[4] ?? "";
    if (valor.split(/[\t\n\f\r ]+/).includes(classe)) return true;
  }
  return false;
}

/** Todos os idiomas, com null onde a página não existe (o alt_c do build.py tem uma chave por idioma). */
function comNulos(alt: Alternativas): Partial<Record<Lang, string | null>> {
  return Object.fromEntries(langs.map((l) => [l, alt[l] ?? null]));
}

/** Um lado do pager: o título cortado e, se foi cortado, o completo (side() dentro de pager() do build.py). */
function ladoDoPaginador(lang: Lang, v: Vizinho | null, direcao: "prev" | "next"): LadoDoPaginador | null {
  if (!v) return null;
  const curto = cortarTitulo(v.titulo);
  return { url: v.url, titulo: curto, completo: curto === v.titulo ? null : { titulo: v.titulo, rotulo: `${t(lang, direcao)}: ${v.titulo}` } };
}

/** pager(lang, prev, nxt, mid) do build.py: só existe se tiver ao menos um dos três. */
export function paginador(lang: Lang, anterior: Vizinho | null, proximo: Vizinho | null, meio: { url: string; rotulo: string } | null): Paginador | null {
  if (!anterior && !proximo && !meio) return null;
  return { anterior: ladoDoPaginador(lang, anterior, "prev"), proximo: ladoDoPaginador(lang, proximo, "next"), meio, rotuloAnterior: t(lang, "prev"), rotuloProximo: t(lang, "next") };
}

/** O texto do capítulo, se tiver algo além de espaços (`make_md(...)(body) if body.strip() else ""`). */
export function notaDoCapitulo(c: CapituloParaLer): string {
  return pyStrip(c.body ?? "") ? (c.rendered?.html ?? "") : "";
}

/** O cabeçalho do capítulo (logo, título, data): build() linhas ~792–799. */
/** O `chapter_note` do work.json no idioma da página, SEM cair para o outro idioma (o aviso de legendas é só do vídeo em inglês). */
export function avisoDoCapitulo(nota: Translatable | undefined, lang: Lang): string | null {
  const texto = typeof nota === "string" ? nota : nota?.[lang];
  return texto && texto.trim() ? texto : null;
}

export function cabecalhoDoCapitulo(obra: ObraParaLer, lang: Lang, p: PaginaDoCapitulo, dataDoCapitulo?: string): CabecalhoDoCapitulo {
  const unico = obra.data.oneshot === true;
  const logo = logoDaObra(obra, lang);
  return {
    logo: logo ? { arquivo: logo, alt: tituloDaObra(obra, lang) } : null,
    linkDaLogo: logo && !unico ? urlDaObra(obra, lang) : null,
    titulo: p.tituloPrincipal,
    classeDoTitulo: unico && logo ? "sr-only" : "chapter-title",
    data: p.data,
    aviso: avisoDoCapitulo(obra.data.chapter_note, lang),
    meta: metaDoCapitulo(obra, lang, dataDoCapitulo ?? p.data?.iso),
    capa: p.formato === "prose" ? capaDaObra(obra, lang) || null : null,
  };
}

/** Modelo F: "2025 · Conto" (o ano da data do capítulo e o tipo da obra; o que faltar some). */
export function metaDoCapitulo(obra: ObraParaLer, lang: Lang, data: string | undefined): string {
  const ano = /^(\d{4})-/.exec(data ?? "")?.[1] ?? "";
  const media = (obra.data as { media?: string | undefined }).media;
  const tipo = media ? ROTULOS_DE_MIDIA[lang][media] ?? "" : "";
  return [ano, tipo].filter(Boolean).join(" · ");
}

/** O miolo conforme o formato (quadrinho, vídeo ou prosa): build() linhas ~800–824. */
export function conteudoDoCapitulo(obra: ObraParaLer, lang: Lang, c: CapituloParaLer, p: PaginaDoCapitulo, glob: FerramentasDaLeitura["glob"]): ConteudoDoCapitulo {
  const nota = notaDoCapitulo(c);
  if (p.formato === "comic") {
    const arquivos = paginasDoQuadrinho(c.data.pages, c.data.pages_glob, glob);
    return {
      formato: "comic",
      paginas: arquivos.map((arquivo, i) => ({ arquivo, alt: `${p.titulo} ${i + 1}` })),
      nota,
      paginador: paginador(lang, p.anterior, p.proximo, p.voltar),
      folheador: null, // o leitor página a página (T17d) precisa dos capítulos vizinhos: leiturasDaObra() o acrescenta
    };
  }
  if (p.formato === "video") {
    const lado = (v: Vizinho | null, d: "prev" | "next"): BotaoLateral | null => (v ? { url: v.url, rotulo: `${t(lang, d)}: ${v.titulo}` } : null);
    return {
      formato: "video",
      youtube: c.data.youtube ?? "",
      tituloDoVideo: p.titulo,
      lados: p.anterior || p.proximo ? { anterior: lado(p.anterior, "prev"), proximo: lado(p.proximo, "next") } : null,
      nota,
      // abaixo do vídeo, só o "voltar" (as setas ficam ao lado do vídeo)
      paginador: paginador(lang, null, null, p.voltar),
    };
  }
  return { formato: "prose", fonteTimes: obra.data.reading_font === "times", nota, paginador: paginador(lang, p.anterior, p.proximo, p.voltar), jogo: janelaDoJogo(obra.data.game, tituloDaObra(obra, lang), lang) };
}

/**
 * Todas as páginas de capítulo de uma obra num idioma (listados e `unlisted`), na ordem do build().
 * `capitulosPorIdioma`: os capítulos da obra em CADA idioma (para os links de idioma: só capítulos listados contam).
 */
export function leiturasDaObra<C extends CapituloParaLer>(
  obra: ObraParaLer,
  lang: Lang,
  capitulosPorIdioma: Readonly<Record<Lang, { listados: readonly C[]; ocultos: readonly C[] }>>,
  ferramentas: FerramentasDaLeitura,
): LeituraDoCapitulo[] {
  const doIdioma = capitulosPorIdioma[lang];
  const capitulos = [...doIdioma.listados, ...doIdioma.ocultos];
  const listadosPorIdioma = Object.fromEntries(langs.map((l) => [l, capitulosPorIdioma[l].listados])) as Record<Lang, readonly C[]>;
  const paginas = paginasDosCapitulos(obra, lang, doIdioma);
  // T17d: os campos que só valem num formato param o build com uma explicação, em vez de não fazer nada em silêncio
  const slug = obra.data._origem.slug;
  if (obra.data.page_runes && paginas.some((p) => p.formato !== "comic")) throw new Error(`content/works/${slug}/work.json: page_runes (o leitor página a página) só vale para quadrinho ("kind": "comic").`);
  if (obra.data.game && paginas.some((p) => p.formato !== "prose")) throw new Error(`content/works/${slug}/work.json: game (a janela da demo e o botão da Steam) não vale para quadrinho nem vídeo: tire o "kind" ou o youtube: do capítulo.`);
  const quantasPaginas = (c: C) => paginasDoQuadrinho(c.data.pages, c.data.pages_glob, ferramentas.glob).length;
  return paginas.map((p, i) => {
    const c = capitulos[i] as C; // paginasDosCapitulos devolve uma página por capítulo, na mesma ordem (listados, depois ocultos)
    const nota = notaDoCapitulo(c);
    const conteudo = conteudoDoCapitulo(obra, lang, c, p, ferramentas.glob);
    if (conteudo.formato === "comic" && obra.data.page_runes) {
      // os vizinhos são os do pager (p.anterior/p.proximo: só entre os listados, nunca num `unlisted`); o anterior leva à ÚLTIMA página dele
      const anterior = p.anterior ? doIdioma.listados[i - 1] : undefined;
      conteudo.folheador = folheadorDoCapitulo(
        lang,
        obra.data.page_runes,
        conteudo.paginas.length,
        p.anterior && anterior ? { ...p.anterior, paginas: quantasPaginas(anterior) } : null,
        p.proximo ? { ...p.proximo, paginas: 0 } : null,
        p.url,
        c.data.page_dots === true,
      );
    }
    return {
      lang,
      url: p.url,
      pasta: p.pasta,
      tituloDaPagina: p.tituloDaPagina,
      descricao: p.descricao,
      imagem: p.imagem,
      noindex: p.oculto,
      alternativas: comNulos(alternativasDoCapitulo(obra.data._origem.slug, p.pasta, listadosPorIdioma)),
      classeDoCorpo: `reader reader-${tipoDaObra(obra)}`,
      avisoDeRascunho: c.data.draft === true ? t(lang, "draft") : null,
      cabecalho: cabecalhoDoCapitulo(obra, lang, p, c.data.date),
      conteudo,
      tituloDaObra: tituloDaObra(obra, lang),
      rotuloDoNumero: obra.data.oneshot === true ? null : `${tk(lang, "chapter", obra.data.kind)} ${numeroDoCapitulo(c)}`,
      episodios:
        conteudo.formato === "video" && obra.data.oneshot !== true
          ? doIdioma.listados.map((x) => ({
              url: urlDoCapitulo(x),
              titulo: tituloDoCapitulo(x, obra),
              rotulo: `${tk(lang, "chapter", obra.data.kind)} ${numeroDoCapitulo(x)}`,
              youtube: (x.data as { youtube?: string | undefined }).youtube ?? "",
              id: `works/${slug}/${x.data._origem.capitulo}`,
              atual: x === c,
            }))
          : [],
      comentarios: ferramentas.comentarios(lang, p.idDosComentarios),
      temCartaQueVira: usaClasse(nota, "flip-card"),
      temPostsAlternados: usaClasse(nota, "embed-alt"),
    };
  });
}
