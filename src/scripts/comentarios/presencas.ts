// As PRESENÇAS e as runas de cada uma (01/12/2026, pedido do autor): a planilha "Runas" do autor (conta sistemahatecycle), copiada aqui.
// Cada linha é uma presença, de O Louco (nº 0) a O Mundo (nº 21); cada runa tem o número da coluna, da esquerda para a direita: o "҂"
// é a 2ª coluna da linha d'O Hierofante, então é a Segunda Runa d'O Hierofante. Casa vazia = runa que ainda não existe ou que é só
// desenho e ainda não entrou na fonte (no site, "" aqui).
//
// Runas que são DESENHOS do autor (não existem no Unicode, ou existem com outro desenho) moram na fonte "Hate Cycle Runas"
// (tools/gerar_fonte_das_runas_proprias.py, desenhos em guardados/runas-proprias/):
//   - Quinta Runa d'A Morte: só desenho → U+E000 (área de uso privado do Unicode: nenhum outro texto usa);
//   - Quinta Runa d'Os Amantes: 𐤚 (U+1091A), com o desenho do autor;
//   - Primeira Runa d'O Sol: ☼ (U+263C), o desenho do autor só com linhas retas.
//   - 02/12 (zip do autor): Primeira Runa d'O Mago 🜾, Décima Runa d'O Julgamento 𐅲, Décima Quinta Runa d'A Torre 𐅰, Décima Sétima
//     Runa d'A Estrela 𐅦 e Décima Sétima Runa d'O Sol 𐅉, cada desenho no código da casa da planilha; e a Primeira Runa d'O Imperador ᚦ.
//   - 02/12 (descrições do autor, desenhadas em geometria: o símbolo com os círculos trocados por losangos): ⸸ ♂ 𐩼 ☉ 🜶 ☮ ♅ ♁ Ꮻ Ꭽ Ꮦ Ю Ω 🜤 ⍾ ⚷
//     ⍕ ♡ ۞ (tools/desenhos_das_runas.py). Ω, Ю e os Cherokee são letras: num comentário, também aparecem com o desenho da runa.
// Runas que na planilha são LETRAS do teclado (U, J, V, Z, P, D) moram num código de uso privado (U+E001…), com o desenho do autor
// (ideia dele, 02/12): a letra digitada num comentário continua letra. Hoje: Sexta Runa d'O Eremita "U" → U+E001, Terceira Runa d'A Justiça "J" → U+E002, Quarta Runa d'A Temperança "V" → U+E003, Oitava Runa d'A Estrela "Z" → U+E004.
//
// Runa nova da planilha (ou desenho novo, zip "Ninth Rune of The Star.png" / "Décima Sétima Runa d'O Sol.png"…): skill hc-runas.
//
// Cor e brilho no mouse (02/12, "Hover Runas.pdf" do autor): `cor` e `brilho` de cada presença; o CSS de EstiloDoEditor.astro tem uma
// regra por presença (tests/presencas.test.ts confere que bate com esta tabela).
//
// A Décima Sexta Runa d'O Mundo é o Ⱍ (U+2C1D), a pedido do autor em 01/12 (na planilha a casa ainda estava vazia).
//
// O "⬡" está em duas presenças (Décima Primeira Runa d'A Temperança e, por enquanto, Sexta Runa d'A Torre): a do site é a d'A Temperança
// (a primeira que aparece, que é a que runaPorSimbolo() devolve).
//
// ⚠ Vai para o navegador (painel de emojis dos comentários): sem imports.

export interface Presenca {
  numero: number;
  en: string;
  pt: string;
  /**
   * A cor da runa e a do brilho em volta dela quando o mouse passa por cima, SÓ no painel de runas dos comentários (no texto do
   * comentário, não: pedido do autor de 02/12): o "Hover Runas.pdf" do autor, 02/12/2026. O Louco não tem (nenhuma runa d'O Louco
   * no site ainda). Mudadas pelo autor em 02/12: A Morte #870909, O Enforcado #116337 e O Mundo #66d426 (cor e brilho iguais). Quando
   * as duas são iguais, o brilho fica um pouco mais fraco (75%, EstiloDoEditor.astro), pedido do autor.
   */
  cor?: string;
  brilho?: string;
  /** runas[0] = a Primeira Runa; "" = casa vazia da planilha. */
  runas: readonly string[];
}

export const PRESENCAS: readonly Presenca[] = [
  { numero: 0, en: "The Fool", pt: "O Louco", runas: [] },
  { numero: 1, en: "The Mage", pt: "O Mago", cor: "#27a2f1", brilho: "#27a2f1", runas: ["🜾"] },
  { numero: 2, en: "The High Priestess", pt: "A Suma Sacerdotisa", cor: "#ffffff", brilho: "#efe034", runas: ["✝", "✡"] },
  { numero: 3, en: "The Empress", pt: "A Imperatriz", cor: "#6dc2ee", brilho: "#c4a0ea", runas: ["ᛁ", "⚴", "ᚻ"] },
  { numero: 4, en: "The Emperor", pt: "O Imperador", cor: "#ffffff", brilho: "#6dc2ee", runas: ["ᚦ", "♂", "ᛗ", "ᛋ"] },
  { numero: 5, en: "The Hierophant", pt: "O Hierofante", cor: "#faffda", brilho: "#98ed2b", runas: ["ᚩ", "҂", "𐦝", "✓", "ᛟ"] },
  { numero: 6, en: "The Lovers", pt: "Os Amantes", cor: "#f072ff", brilho: "#f072ff", runas: ["心", "♡", "ᛃ", "𐤉", "𐤚", "₪"] },
  { numero: 7, en: "The Chariot", pt: "A Carruagem", cor: "#8a28e5", brilho: "#8a28e5", runas: ["⚷", "Т", "¥", "𑢫", "く", "모", "ᗐ"] },
  { numero: 8, en: "The Strength", pt: "A Força", cor: "#b81c1c", brilho: "#b81c1c", runas: ["ᚣ", "弓", "♐", "ᚸ", "エ", "ꑭ", "⼒", "Ⱝ"] },
  { numero: 9, en: "The Hermit", pt: "O Eremita", cor: "#bda2da", brilho: "#bda2da", runas: ["🜁", "⍾", "虫", "⍕", "Κ", "\uE001", "ᛏ", "ᚱ", "♅"] },
  { numero: 10, en: "The Wheel of Fortune", pt: "A Roda da Fortuna", cor: "#ff3a84", brilho: "#ff3a84", runas: ["Ω", "𝈒", "🜤", "۞", "ᚹ", "𒇫", "𐅜", "Ⱋ", "𐋄", "ਲ"] },
  { numero: 11, en: "The Justice", pt: "A Justiça", cor: "#61c0ec", brilho: "#61c0ec", runas: ["Γ", "⌗", "\uE002", "♎", "⋋", "◫", "𐦚", "⑁", "𖩐", "⏃", "ⵇ"] },
  { numero: 12, en: "The Hanged Man", pt: "O Enforcado", cor: "#116337", brilho: "#116337", runas: ["𑢾", "🝀", "🝂", "Ꮦ", "Ю", "Υ", "♇", "Ж", "ʔ", "⍽", "𐰤", "И"] },
  { numero: 13, en: "The Death", pt: "A Morte", cor: "#870909", brilho: "#870909", runas: ["🜂", "火", "ᚳ", "Σ", "\uE000", "𐌄", "Ξ", "F", "ᛠ", "⧮", "🝃", "🝘", "ᛈ"] },
  { numero: 14, en: "The Temperance", pt: "A Temperança", cor: "#e5ec21", brilho: "#e5ec21", runas: ["ᚫ", "平", "☮", "\uE003", "ᛝ", "𐌎", "Ֆ", "ㄘ", "ⵎ", "𑢬", "⬡", "ᱵ", "ʒ", "Ⱊ"] },
  { numero: 15, en: "The Devil", pt: "O Diabo", cor: "#000000", brilho: "#4510cb", runas: ["🜍", "⛧", "卍", "⊥", "🝪", "ᛣ", "П", "Ł", "ᔨ", "⸸", "𐩼", "𑫋", "𐅥", "𐘲", "ᚾ"] },
  { numero: 16, en: "The Tower", pt: "A Torre", cor: "#91d73e", brilho: "#90e358", runas: ["☐", "Η", "⋉", "🝧", "Ѧ", "\uE007", "ᛤ", "⛉", "𐌇", "ᛄ", "᭻", "𐌙", "⛩", "ᚬ", "𐅰", "⎍"] },
  { numero: 17, en: "The Star", pt: "A Estrela", cor: "#c8d2ff", brilho: "#0e2cb0", runas: ["⧰", "✧", "🜨", "√", "⊹", "𐌌", "⚼", "\uE004", "夕", "‡", "𑫐", "🜎", "Ⰾ", "𐘇", "𐰭", "𐰰", "𐅦"] },
  { numero: 18, en: "The Moon", pt: "A Lua", cor: "#23e0a4", brilho: "#23e0a4", runas: ["🜄", "♆", "ட", "ᛖ", "ᛡ", "𐰢", "水", "ᛒ", "ᛇ", "世", "ᚠ", "Ꭲ", "♮", "ᛚ", "♊", "⚺", "☽", "月"] },
  { numero: 19, en: "The Sun", pt: "O Sol", cor: "#f38e18", brilho: "#f38e18", runas: ["☼", "ᚿ", "ꮤ", "ᛞ", "☉", "🜶", "ፔ", "\uE005", "ⵅ", "Ꮨ", "Ⰱ", "𐊙", "光", "⌥", "𐰔", "ｻ", "𐅉", "𐩹", "𑢴"] },
  { numero: 20, en: "The Judgement", pt: "O Julgamento", cor: "#fae99b", brilho: "#ffdf48", runas: ["Λ", "🜙", "\uE006", "𑢶", "꓀", "𐱃", "Ϝ", "⌤", "𐙎", "𐅲", "🜏", "𐤎", "𑢥", "𑫏", "Ⴇ", "Ⴤ", "Ꮵ", "Ꮻ", "Ꭽ", "𑢿"] },
  { numero: 21, en: "The World", pt: "O Mundo", cor: "#66d426", brilho: "#66d426", runas: ["🜃", "🜲", "◇", "ᛥ", "土", "山", "ᚷ", "⩜", "♁", "⑄", "ク", "𖦐", "ᛮ", "Ⱌ", "𐔙", "Ⱍ", "Ⰵ", "𑀒", "∞", "𝆦", "⧖"] },
];

/**
 * As runas que o site JÁ usa: as do fundo (RUNES de src/lib/runas.ts, na mesma ordem) e as das estrelas dos favoritos (star_runes dos
 * work.json). O painel de runas dos comentários mostra só estas, na ordem das presenças. tests/presencas.test.ts confere que esta lista
 * é exatamente a do site (runa nova no fundo ou numa estrela = acrescentar aqui também).
 */
export const RUNAS_DO_SITE = "✝✡ᛁ⚴ᚻᛗᛋᛟᚩ҂ᛃ𐤉Т모ᗐᚣ♐ᚸエꑭⰝ🜁Γᚱᛏ🜂⬡🜄🜃Λᛖ⧮⧰ᛚ𐩹ᛮ𐱃Ⰱ𐊙𑢶⚼ПŁᔨᚫΥ🝂🝘🝃FΣ𐌄Κ𐰤⌗🝧Ѧᛤ⛉𐌇ᛄ𐌙᭻⛩ᚬ⎍ᛇᛒⵅᛞꮤ𐘇𐰭𐤎꓀土◇⧖ᚷ🜲ᛡ⊥‡◫⋋⏃Иᚳ𐰔⌥ᛝᚹ𝈒𐙎⌤𑀒𝆦山ᛥ🜙√⊹𐌌⋉𐌎🜍ᛠ虫弓⼒Ⱝ心🝪𐘲ᚾ𖦐𐔙ᛈ\uE000𐤚☼Ξ🜎𐰰ⵎ𑢬ⵇ𐋄⚺平☐𐦚⑁¥🝀𑢾🜾𐅲𐅰𐅦𐅉ᚦ⸸♂𐩼☉🜶☮♅♁ᏫᎭᏖЮΩ🜤⍾⚷⍕♡۞𐦝✓₪𑢫く\uE001𒇫𐅜Ⱋਲ\uE002♎𖩐♇Жʔ⍽火\uE003ՖㄘᱵʒⰚᛣ𑫋𐅥Η✧🜨\uE004夕𑫐Ⰾ♆ட𐰢水世ᚠᎢ♮♊☽月ᚿፔ\uE005Ꮨ光ｻ𑢴\uE006Ϝ🜏𑢥𑫏ႧჄᏥ𑢿⩜⑄クⰜⰅ∞\uE007⛧";

/**
 * 02/12/2026 (pedido do autor): runas que vão SÓ para a aba de runas dos comentários, nunca para o fundo do site (por isso não estão
 * em RUNES). Hoje a Segunda e a Terceira Runa d'O Diabo (⛧ já estava no site pelas estrelas dos favoritos). Os recortes de fonte também
 * as incluem (tools/gerar_fontes_das_runas.py lê esta linha).
 */
export const RUNAS_SO_NO_PAINEL = "⛧卍";

/** Símbolos que o navegador desenharia como emoji colorido: no painel e no comentário vão com o seletor de texto U+FE0E (RUNES_TEXT_PRES). */
export const RUNAS_COM_SELETOR_DE_TEXTO = "✝✡♐⚴⚼⛉⛩⬡◇⌗♂☮";

/**
 * As runas do painel, em blocos (um por presença, na ordem: a Sacerdotisa, a Imperatriz…), cada runa já com o U+FE0E quando precisa.
 * Só as do site que estão na planilha; runa repetida na planilha (⬡) fica só na primeira presença.
 */
export function blocosDeRunas(): { presenca: Presenca; runas: { simbolo: string; numero: number }[] }[] {
  const noSite = new Set([...Array.from(RUNAS_DO_SITE), ...Array.from(RUNAS_SO_NO_PAINEL)]);
  const ja = new Set<string>();
  const saida: { presenca: Presenca; runas: { simbolo: string; numero: number }[] }[] = [];
  for (const presenca of PRESENCAS) {
    const runas: { simbolo: string; numero: number }[] = [];
    presenca.runas.forEach((r, i) => {
      if (!r || !noSite.has(r) || ja.has(r)) return;
      ja.add(r);
      runas.push({ simbolo: RUNAS_COM_SELETOR_DE_TEXTO.includes(r) ? r + "\uFE0E" : r, numero: i + 1 });
    });
    if (runas.length) saida.push({ presenca, runas });
  }
  return saida;
}

/** A primeira presença e o número de uma runa (pelo símbolo, sem o seletor U+FE0E); null se ela não está na planilha. */
export function runaPorSimbolo(simbolo: string): { presenca: Presenca; numero: number } | null {
  const s = simbolo.replace(/[\uFE0E\uFE0F]/g, "");
  for (const p of PRESENCAS) {
    const i = p.runas.indexOf(s);
    if (i >= 0) return { presenca: p, numero: i + 1 };
  }
  return null;
}

const ORDINAIS_EN = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth",
  "Thirteenth", "Fourteenth", "Fifteenth", "Sixteenth", "Seventeenth", "Eighteenth", "Nineteenth", "Twentieth", "Twenty-first"];
const ORDINAIS_PT = ["Primeira", "Segunda", "Terceira", "Quarta", "Quinta", "Sexta", "Sétima", "Oitava", "Nona", "Décima", "Décima Primeira",
  "Décima Segunda", "Décima Terceira", "Décima Quarta", "Décima Quinta", "Décima Sexta", "Décima Sétima", "Décima Oitava", "Décima Nona",
  "Vigésima", "Vigésima Primeira"];

/** O nome de uma runa: "Second Rune of The Hierophant" / "Segunda Runa d'O Hierofante". */
export function nomeDaRuna(presenca: Presenca, numero: number, lang: string): string {
  if (lang === "pt") {
    const [artigo, ...resto] = presenca.pt.split(" ");
    return `${ORDINAIS_PT[numero - 1] ?? numero} Runa d'${artigo} ${resto.join(" ")}`;
  }
  return `${ORDINAIS_EN[numero - 1] ?? numero} Rune of ${presenca.en}`;
}

/**
 * A runa pelo nome do arquivo do autor, em inglês ("Ninth Rune of The Star.png") ou em português ("Décima Sétima Runa d'O Sol.png",
 * como no zip de 02/12) → { presença, número } (para a skill hc-runas).
 */
export function runaPeloNome(nome: string): { presenca: Presenca; numero: number } | null {
  const base = nome.normalize("NFC").replace(/\.[a-z]+$/i, "").trim();
  const en = base.match(/^([A-Za-z-]+) Rune of (.+)$/);
  if (en) {
    const numero = ORDINAIS_EN.findIndex((o) => o.toLowerCase() === (en[1] ?? "").toLowerCase()) + 1;
    const presenca = PRESENCAS.find((p) => p.en.toLowerCase() === (en[2] ?? "").trim().toLowerCase());
    return numero > 0 && presenca ? { presenca, numero } : null;
  }
  const pt = base.match(/^(.+?) Runa d['’](.+)$/);
  if (!pt) return null;
  const numero = ORDINAIS_PT.findIndex((o) => o.toLowerCase() === (pt[1] ?? "").trim().toLowerCase()) + 1;
  const presenca = PRESENCAS.find((p) => p.pt.toLowerCase() === (pt[2] ?? "").trim().toLowerCase());
  return numero > 0 && presenca ? { presenca, numero } : null;
}
