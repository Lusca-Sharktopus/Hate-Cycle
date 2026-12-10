// Resumos de texto: o que aparece no lugar de um `summary:` que o autor não escreveu.
//
// Funções puras, portadas do build.py (prova: tests/regras.test.ts, referência tools/regras_ref.py):
//   resumoAutomatico() → excerpt()           linha ~441  (primeiras palavras do texto, sem HTML/embeds/markdown)
//   textoPuro()        → plain()             linha ~453  (o texto inteiro, nas mesmas condições)
//   resumoDaNoticia()  → `summary or excerpt(body)`   linhas ~707 e ~837
//   textoDeBusca…()    → `hay` da lista de notícias    linha ~838 (o que a caixa de busca "enxerga")
//
// Cuidados de tradução do Python para o JavaScript (os mesmos de src/lib/markdown.ts):
//  - \s do Python ≠ \s do JavaScript → classe ESPACOS_PY; \b do Python é Unicode → (?![\p{L}\p{N}_]);
//  - len() e fatias do Python contam caracteres Unicode (pontos de código), não pedaços UTF-16 → Array.from().
import { formatarData } from "./datas";
import type { Lang } from "./config";
import { ESPACOS_PY, pyStrip } from "./frontmatter";
import { CLASSES_DO_PYTHON } from "./markdown";

const W = CLASSES_DO_PYTHON.w;
const S = ESPACOS_PY;

/**
 * Pedido do autor (28/11/2026): parágrafo que é SÓ um link (`[Assistir no YouTube](…)`, `[[works/x|Leia aqui!]]`, `<a href>…</a>`)
 * não entra no resumo. Imagem sozinha (`![legenda](…)`) continua como antes. Igual ao excerpt() do build.py.
 */
const RE_PARAGRAFO_SO_LINK = /^[ \t]*(?:(?<!!)\[[^\]\n]*\]\([^)\n]*\)|\[\[[^\]\n]+\]\]|<a[ \t][^>\n]*>[^\n]*?<\/a>)[ \t]*$/gmu;
const RE_ATALHO_OU_EMBED = /\{\{[^}]*\}\}/gu;
/** <script>…</script>, <blockquote>…</blockquote>, <iframe>, <div>, <figure>, <style>: some o bloco inteiro. */
const RE_BLOCO_DE_HTML = new RegExp(`<(script|blockquote|iframe|div|figure|style)(?![${W}])[\\s\\S]*?</\\1>`, "gu");
const RE_TAG = /<[^>]+>/gu;
const RE_LINK_COM_ROTULO = /\[\[[^\]|]+\|([^\]]+)\]\]/gu;
const RE_LINK_SIMPLES = /\[\[([^\]]+)\]\]/gu;
const RE_IMAGEM_OU_LINK = /!?\[([^\]]*)\]\([^)]*\)/gu;
// O "_" só sai quando marca ênfase; dentro de palavra fica (@joao_tmzl, snake_case). Correção de 10/12/2026 (igual ao excerpt() do build.py).
const RE_SINAIS_DE_MARKDOWN = new RegExp(`[*#>]+|(?<![${W}])_+|_+(?![${W}])`, "gu");
const RE_ESPACOS = new RegExp(`[${S}]+`, "gu");

/** Quantos caracteres tem o resumo automático de uma notícia (o `n=130` do excerpt). */
export const TAMANHO_DO_RESUMO = 130;

/**
 * excerpt(body, n) do build.py: primeiras palavras do texto, sem HTML, embeds ({{…}}), [[links]] nem sinais de Markdown.
 * Passou de `limite` caracteres: corta, volta ao último espaço, tira pontuação do fim e acrescenta "…".
 */
export function resumoAutomatico(corpo: string, limite = TAMANHO_DO_RESUMO): string {
  let texto = corpo.replace(RE_PARAGRAFO_SO_LINK, " ");
  texto = texto.replace(RE_ATALHO_OU_EMBED, " ");
  texto = texto.replace(RE_BLOCO_DE_HTML, " ");
  texto = texto.replace(RE_TAG, " ");
  texto = texto.replace(RE_LINK_COM_ROTULO, "$1");
  texto = texto.replace(RE_LINK_SIMPLES, (_t, chave: string) => chave.split("/").pop() ?? "");
  texto = texto.replace(RE_IMAGEM_OU_LINK, "$1");
  texto = texto.replace(RE_SINAIS_DE_MARKDOWN, "");
  texto = pyStrip(texto.replace(RE_ESPACOS, " "));
  const pontos = Array.from(texto);
  if (pontos.length <= limite) return texto;
  const corte = pontos.slice(0, limite).join("");
  const ultimoEspaco = corte.lastIndexOf(" "); // rsplit(" ", 1)[0]: sem espaço nenhum, fica tudo
  const ate = ultimoEspaco < 0 ? corte : corte.slice(0, ultimoEspaco);
  return ate.replace(/[ ,;:.-]+$/u, "") + "…";
}

/** plain(body) do build.py: o mesmo tratamento, sem cortar (o limite é 100000 caracteres). */
export function textoPuro(corpo: string): string {
  return resumoAutomatico(corpo, 100000);
}

/** O texto que a notícia mostra nas listas: o `summary:` do autor, ou — se vazio/ausente — o resumo automático do corpo. */
export function resumoDaNoticia(resumoEscrito: string | undefined, corpo: string): string {
  return resumoEscrito || resumoAutomatico(corpo);
}

/**
 * T17j (pedido do autor, 21/10/2026): o resumo da lista de Notícias foi CORTADO? Só o resumo automático é cortado (o `summary:` do autor
 * é mostrado inteiro). Cortado = o resumo automático não é o texto inteiro (é ele que termina no "…" que o excerpt() acrescenta).
 */
export function resumoFoiCortado(resumoEscrito: string | undefined, corpo: string): boolean {
  return !resumoEscrito && resumoAutomatico(corpo) !== textoPuro(corpo);
}

/** Quantos caracteres, no mínimo, somem no degradê do fim de um resumo cortado (a última palavra, e a anterior se ela for curta). */
export const CARACTERES_DO_DEGRADE = 8;

/**
 * Um resumo cortado ("… frase até aqui…") em duas partes: o começo, que aparece normal, e o fim (as últimas palavras, com pelo menos
 * CARACTERES_DO_DEGRADE letras), que some num degradê. Sem o "…" do fim: as reticências passam a fazer parte do "…leia mais".
 * Juntas, as duas partes são o resumo inteiro menos o "…" (nenhuma letra some do texto: o degradê é só visual).
 */
export function partesDoResumoCortado(resumo: string): { inicio: string; fim: string } {
  const texto = resumo.endsWith("…") ? resumo.slice(0, -1) : resumo;
  let corte = texto.length;
  while (corte > 0) {
    const espaco = texto.lastIndexOf(" ", corte - 1);
    if (espaco <= 0) {
      corte = 0;
      break;
    }
    corte = espaco + 1;
    if (Array.from(texto.slice(corte)).length >= CARACTERES_DO_DEGRADE) break;
    corte = espaco;
  }
  return { inicio: texto.slice(0, corte), fim: texto.slice(corte) };
}

/** Quantos caracteres do texto da notícia entram na busca da lista (o `[:1500]` do build.py). */
export const CARACTERES_DA_BUSCA = 1500;

/**
 * O `data-search` de cada notícia da lista: título, etiquetas, data escrita e o início do texto, separados por espaço.
 * É nele que a caixa de busca da página Notícias procura (static/site.js, bloco 6).
 */
export function textoDeBuscaDaNoticia(lang: Lang, n: { titulo: string; tags: readonly string[]; data: string | undefined; corpo: string }): string {
  const inicio = Array.from(textoPuro(n.corpo)).slice(0, CARACTERES_DA_BUSCA).join("");
  return [n.titulo, n.tags.join(" "), formatarData(lang, n.data ?? ""), inicio].join(" ");
}
