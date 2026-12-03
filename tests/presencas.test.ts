// @vitest-environment happy-dom
// As presenças e as runas (01/12/2026, pedido do autor): a planilha "Runas" do autor em src/scripts/comentarios/presencas.ts, a aba de
// runas do painel de emojis dos comentários (na ordem das presenças, com separadores) e a fonte própria "Hate Cycle Runas".
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { RUNES, RUNES_TEXT_PRES } from "../src/lib/runas";
import { GRUPOS_DE_EMOJIS } from "../src/scripts/comentarios/emojis";
import { corpoDoComentario } from "../src/scripts/comentarios/midia";
import {
  PRESENCAS,
  RUNAS_COM_SELETOR_DE_TEXTO,
  RUNAS_DO_SITE,
  RUNAS_SO_NO_PAINEL,
  blocosDeRunas,
  nomeDaRuna,
  runaPeloNome,
  runaPorSimbolo,
} from "../src/scripts/comentarios/presencas";

const RAIZ = join(__dirname, "..");
/** As runas que são desenhos do autor na fonte "Hate Cycle Runas" (tools/gerar_fonte_das_runas_proprias.py). */
const DESENHOS = ["ʒ", "ʔ", "Ω", "Ю", "Ֆ", "۞", "ਲ", "ட", "Ⴇ", "Ⴤ", "ፔ", "Ꭽ", "Ꮦ", "Ꮨ", "Ꮵ", "Ꮻ", "ᚠ", "ᚦ", "ᱵ", "₪", "∞", "⍕", "⍾", "⑄", "☉", "☮", "☼", "☽", "♁", "♂", "♅", "♆", "♇", "♊", "♎", "♡", "⚷", "✓", "✧", "Ⰱ", "Ⰵ", "Ⰾ", "Ⱊ", "Ⱋ", "Ⱌ", "Ⱍ", "⸸", "⼒", "く", "ク", "ㄘ", "世", "光", "夕", "山", "平", "弓", "心", "月", "水", "火", "虫", "\uE000", "\uE001", "\uE002", "\uE003", "\uE004", "\uE005", "\uE006", "\uE007", "ｻ", "𐅉", "𐅥", "𐅦", "𐅰", "𐅲", "𐤚", "𐦚", "𐦝", "𐩼", "𑢫", "𑢴", "𑢾", "𑢿", "𑫋", "𑫏", "𑫐", "𒇫", "𖩐", "🜎", "🜏", "🜤", "🜨", "🜶", "🜾", "🝀", "🝪"];
const semSeletor = (s: string) => s.replace(/[︎️]/g, "");

function runasDasEstrelas(): string[] {
  const saida: string[] = [];
  for (const obra of readdirSync(join(RAIZ, "content/works"))) {
    let w: { star_runes?: { list?: string[]; final?: string | string[] } };
    try {
      w = JSON.parse(readFileSync(join(RAIZ, "content/works", obra, "work.json"), "utf8"));
    } catch {
      continue;
    }
    const sr = w.star_runes;
    if (!sr) continue;
    const finais = typeof sr.final === "string" ? [sr.final] : (sr.final ?? []);
    for (const r of [...(sr.list ?? []), ...finais]) saida.push(semSeletor(r));
  }
  return saida;
}

describe("a tabela das presenças", () => {
  test("22 presenças, de O Louco (0) a O Mundo (21), na ordem", () => {
    expect(PRESENCAS.map((p) => p.numero)).toEqual([...Array(22).keys()]);
    expect(PRESENCAS[0]?.en).toBe("The Fool");
    expect(PRESENCAS[21]?.en).toBe("The World");
  });
  test("os nomes das runas: o exemplo do autor e os desenhos próprios", () => {
    const hier = runaPorSimbolo("҂");
    expect(hier && nomeDaRuna(hier.presenca, hier.numero, "en")).toBe("Second Rune of The Hierophant");
    expect(hier && nomeDaRuna(hier.presenca, hier.numero, "pt")).toBe("Segunda Runa d'O Hierofante");
    const sol = runaPorSimbolo("☼");
    expect(sol && nomeDaRuna(sol.presenca, sol.numero, "pt")).toBe("Primeira Runa d'O Sol");
    const morte = runaPorSimbolo("");
    expect(morte && nomeDaRuna(morte.presenca, morte.numero, "pt")).toBe("Quinta Runa d'A Morte");
    const amantes = runaPorSimbolo("𐤚");
    expect(amantes && nomeDaRuna(amantes.presenca, amantes.numero, "pt")).toBe("Quinta Runa d'Os Amantes");
    // ⬡ está em duas presenças: a do site é a d'A Temperança (11ª)
    expect(runaPorSimbolo("⬡︎")).toMatchObject({ presenca: { en: "The Temperance" }, numero: 11 });
  });
  test("o nome do arquivo do autor vira a runa (para a skill hc-runas), em inglês ou em português", () => {
    expect(runaPeloNome("Décima Sétima Runa d'O Sol.png")).toMatchObject({ presenca: { en: "The Sun" }, numero: 17 });
    expect(runaPeloNome("De\u0301cima Quinta Runa d'A Torre.png")).toMatchObject({ presenca: { en: "The Tower" }, numero: 15 });
    expect(runaPeloNome("Primeira Runa d'O Mago.png")).toMatchObject({ presenca: { en: "The Mage" }, numero: 1 });
    expect(runaPeloNome("Quinta Runa d'Os Amantes.png")).toMatchObject({ presenca: { en: "The Lovers" }, numero: 5 });
    expect(runaPeloNome("Segunda Runa d'A Suma Sacerdotisa.png")).toMatchObject({ presenca: { en: "The High Priestess" }, numero: 2 });
    expect(runaPeloNome("Primeira Runa d'O Ninguém.png")).toBeNull();
    expect(runaPeloNome("Ninth Rune of The Star.png")).toMatchObject({ presenca: { en: "The Star" }, numero: 9 });
    expect(runaPeloNome("First Rune of The Mage.png")).toMatchObject({ presenca: { en: "The Mage" }, numero: 1 });
    expect(runaPeloNome("Twenty-first Rune of The World.png")).toMatchObject({ presenca: { en: "The World" }, numero: 21 });
    expect(runaPeloNome("Rune of Nothing.png")).toBeNull();
    expect(runaPeloNome("First Rune of The Nobody.png")).toBeNull();
  });
});

describe("as runas do site", () => {
  test("RUNAS_DO_SITE = as do fundo (RUNES) + as das estrelas dos favoritos, sem tirar nem pôr", () => {
    expect(Array.from(RUNAS_DO_SITE)).toEqual([...new Set([...Array.from(RUNES), ...runasDasEstrelas()])]);
  });
  test("os desenhos próprios saíram das letras: nada de 'a' nem 'b' nas runas", () => {
    expect(Array.from(RUNES)).not.toContain("a");
    expect(Array.from(RUNES)).not.toContain("b");
    expect(Array.from(RUNES)).toEqual(expect.arrayContaining(["", "𐤚", "☼"]));
  });
  test("o seletor de texto do painel é o mesmo do fundo (RUNES_TEXT_PRES)", () => {
    expect(new Set(Array.from(RUNAS_COM_SELETOR_DE_TEXTO))).toEqual(new Set(RUNES_TEXT_PRES));
  });
});

describe("a aba de runas do painel de emojis", () => {
  const blocos = blocosDeRunas();
  const aba = GRUPOS_DE_EMOJIS.find((g) => g.id === "runas");
  test("começa com 🜾 (a Primeira Runa d'O Mago, desde 02/12), depois ✝ (a Primeira d'A Suma Sacerdotisa), ✡︎ e ᛁ", () => {
    expect(aba?.lista.slice(0, 4)).toEqual(["🜾", "✝︎", "✡︎", "ᛁ"]);
    // o símbolo da própria aba também é a Primeira Runa d'O Mago (02/12; antes 🝪)
    expect(aba?.icone).toBe("🜾");
    expect(blocos[0]?.presenca.en).toBe("The Mage");
    expect(blocos[1]?.presenca.en).toBe("The High Priestess");
    expect(blocos[2]?.runas.map((r) => r.simbolo)).toEqual(["ᛁ", "⚴︎", "ᚻ"]);
  });
  test("blocos na ordem das presenças, runas na ordem do número, cada runa uma vez", () => {
    const numeros = blocos.map((b) => b.presenca.numero);
    expect(numeros).toEqual([...numeros].sort((a, b) => a - b));
    for (const b of blocos) expect(b.runas.map((r) => r.numero)).toEqual([...b.runas.map((r) => r.numero)].sort((a, c) => a - c));
    const todas = aba?.lista.map(semSeletor) ?? [];
    expect(new Set(todas).size).toBe(todas.length);
  });
  test("02/12: a Segunda e a Terceira Runa d'O Diabo (⛧ 卍) estão na aba, mas 卍 não está no fundo do site", () => {
    expect(aba?.lista).toEqual(expect.arrayContaining(["⛧", "卍"]));
    expect(Array.from(RUNES)).not.toContain("卍");
    expect(Array.from(RUNES)).not.toContain("⛧");
    const diabo = blocos.find((b) => b.presenca.en === "The Devil");
    expect(diabo?.runas.slice(0, 3).map((r) => r.simbolo)).toEqual(["🜍", "⛧", "卍"]);
    const cobertura = JSON.parse(readFileSync(join(RAIZ, "src/assets/fontes/runas/cobertura.json"), "utf8")) as { glifos: string[] }[];
    expect(cobertura.some((c) => c.glifos.includes("534D"))).toBe(true);
  });
  test("todas as runas do site estão na tabela (o Ⱍ, U+2C1D, é a Décima Sexta Runa d'O Mundo, 01/12)", () => {
    const naPlanilha = new Set(PRESENCAS.flatMap((p) => p.runas));
    const fora = Array.from(RUNAS_DO_SITE).filter((r) => !naPlanilha.has(r));
    expect(fora).toEqual([]);
    const mundo = runaPorSimbolo("Ⱍ");
    expect(mundo && nomeDaRuna(mundo.presenca, mundo.numero, "pt")).toBe("Décima Sexta Runa d'O Mundo");
    expect(new Set(aba?.lista.map(semSeletor))).toEqual(new Set([...Array.from(RUNAS_DO_SITE), ...Array.from(RUNAS_SO_NO_PAINEL)].filter((r) => naPlanilha.has(r))));
  });
  test("os desenhos próprios estão na aba (e no fundo do site)", () => {
    expect(aba?.lista.map(semSeletor)).toEqual(expect.arrayContaining(DESENHOS));
    expect(Array.from(RUNES)).toEqual(expect.arrayContaining(DESENHOS));
  });
});

describe("a fonte própria Hate Cycle Runas", () => {
  test("só tem os códigos dos desenhos (nenhuma letra), e o CSS do site diz o mesmo", () => {
    const cobertura = JSON.parse(readFileSync(join(RAIZ, "src/assets/fontes/runas/cobertura.json"), "utf8")) as { familia: string; glifos: string[] }[];
    const codigos = DESENHOS.map((d) => d.codePointAt(0)!).sort((a, b) => a - b);
    expect(cobertura.find((c) => c.familia === "Hate Cycle Runas")?.glifos.map((g) => parseInt(g, 16)).sort((a, b) => a - b)).toEqual(codigos);
    const css = readFileSync(join(RAIZ, "src/styles/fontes-das-runas.css"), "utf8");
    const faixa = css.match(/font-family: "Hate Cycle Runas";[^}]*unicode-range: ([^;]+);/)?.[1] ?? "";
    expect(faixa).not.toMatch(/U\+(4[1-9A-F]|5[0-9A]|6[1-9A-F]|7[0-9A])\b/); // nenhuma letra A–Z / a–z
    for (const c of codigos) expect(faixa.split(",").some((p) => {
      const [ini, fim] = p.replace(/U\+/g, "").split("-").map((x) => parseInt(x, 16));
      return c >= ini! && c <= (fim ?? ini!);
    })).toBe(true);
  });
  test("02/12: os desenhos do zip têm os nomes certos (o código é o da casa da planilha)", () => {
    const nomes = (s: string) => {
      const r = runaPorSimbolo(s);
      return r && nomeDaRuna(r.presenca, r.numero, "pt");
    };
    expect(nomes("🜾")).toBe("Primeira Runa d'O Mago");
    expect(nomes("𐅲")).toBe("Décima Runa d'O Julgamento");
    expect(nomes("𐅰")).toBe("Décima Quinta Runa d'A Torre");
    expect(nomes("𐅦")).toBe("Décima Sétima Runa d'A Estrela");
    expect(nomes("𐅉")).toBe("Décima Sétima Runa d'O Sol");
    expect(nomes("ᚦ")).toBe("Primeira Runa d'O Imperador");
    // 02/12: as desenhadas em geometria (tools/desenhos_das_runas.py), com os nomes da lista do autor
    expect(nomes("⸸")).toBe("Décima Runa d'O Diabo");
    expect(nomes("♂")).toBe("Segunda Runa d'O Imperador");
    expect(nomes("𐩼")).toBe("Décima Primeira Runa d'O Diabo");
    expect(nomes("☉")).toBe("Quinta Runa d'O Sol");
    expect(nomes("🜶")).toBe("Sexta Runa d'O Sol");
    expect(nomes("☮")).toBe("Terceira Runa d'A Temperança");
    expect(nomes("♅")).toBe("Nona Runa d'O Eremita");
    expect(nomes("♁")).toBe("Nona Runa d'O Mundo");
    expect(nomes("Ꮻ")).toBe("Décima Oitava Runa d'O Julgamento");
    expect(nomes("Ꭽ")).toBe("Décima Nona Runa d'O Julgamento");
    expect(nomes("Ꮦ")).toBe("Quarta Runa d'O Enforcado");
    expect(nomes("Ю")).toBe("Quinta Runa d'O Enforcado");
    expect(nomes("Ω")).toBe("Primeira Runa d'A Roda da Fortuna");
    expect(nomes("🜤")).toBe("Terceira Runa d'A Roda da Fortuna");
    expect(nomes("⍾")).toBe("Segunda Runa d'O Eremita");
    expect(nomes("⚷")).toBe("Primeira Runa d'A Carruagem");
    expect(nomes("⍕")).toBe("Quarta Runa d'O Eremita");
    expect(nomes("♡")).toBe("Segunda Runa d'Os Amantes");
    expect(nomes("۞")).toBe("Quarta Runa d'A Roda da Fortuna");
    expect(nomes("𐦝")).toBe("Terceira Runa d'O Hierofante");
    expect(nomes("✓")).toBe("Quarta Runa d'O Hierofante");
    expect(nomes("₪")).toBe("Sexta Runa d'Os Amantes");
    expect(nomes("𑢫")).toBe("Quarta Runa d'A Carruagem");
    expect(nomes("く")).toBe("Quinta Runa d'A Carruagem");
    expect(nomes("\uE001")).toBe("Sexta Runa d'O Eremita");
    expect(nomes("𒇫")).toBe("Sexta Runa d'A Roda da Fortuna");
    expect(nomes("\uE007")).toBe("Sexta Runa d'A Torre");
    expect(nomes("Ⱋ")).toBe("Oitava Runa d'A Roda da Fortuna");
    expect(nomes("ਲ")).toBe("Décima Runa d'A Roda da Fortuna");
    expect(nomes("\uE002")).toBe("Terceira Runa d'A Justiça");
    expect(nomes("♎")).toBe("Quarta Runa d'A Justiça");
    expect(nomes("𖩐")).toBe("Nona Runa d'A Justiça");
    expect(nomes("♇")).toBe("Sétima Runa d'O Enforcado");
    expect(nomes("ʔ")).toBe("Nona Runa d'O Enforcado");
    expect(nomes("火")).toBe("Segunda Runa d'A Morte");
    expect(nomes("\uE003")).toBe("Quarta Runa d'A Temperança");
    expect(nomes("Ֆ")).toBe("Sétima Runa d'A Temperança");
    expect(nomes("ㄘ")).toBe("Oitava Runa d'A Temperança");
    expect(nomes("ᱵ")).toBe("Décima Segunda Runa d'A Temperança");
    expect(nomes("ʒ")).toBe("Décima Terceira Runa d'A Temperança");
    expect(nomes("Ⱊ")).toBe("Décima Quarta Runa d'A Temperança");
    expect(nomes("𑫋")).toBe("Décima Segunda Runa d'O Diabo");
    expect(nomes("𐅥")).toBe("Décima Terceira Runa d'O Diabo");
    expect(nomes("✧")).toBe("Segunda Runa d'A Estrela");
    expect(nomes("🜨")).toBe("Terceira Runa d'A Estrela");
    expect(nomes("\uE004")).toBe("Oitava Runa d'A Estrela");
    expect(nomes("夕")).toBe("Nona Runa d'A Estrela");
    expect(nomes("𑫐")).toBe("Décima Primeira Runa d'A Estrela");
    expect(nomes("Ⰾ")).toBe("Décima Terceira Runa d'A Estrela");
    expect(nomes("♆")).toBe("Segunda Runa d'A Lua");
    expect(nomes("ட")).toBe("Terceira Runa d'A Lua");
    expect(nomes("水")).toBe("Sétima Runa d'A Lua");
    expect(nomes("世")).toBe("Décima Runa d'A Lua");
    expect(nomes("ᚠ")).toBe("Décima Primeira Runa d'A Lua");
    expect(nomes("♊")).toBe("Décima Quinta Runa d'A Lua");
    expect(nomes("☽")).toBe("Décima Sétima Runa d'A Lua");
    expect(nomes("月")).toBe("Décima Oitava Runa d'A Lua");
    expect(nomes("ፔ")).toBe("Sétima Runa d'O Sol");
    expect(nomes("\uE005")).toBe("Oitava Runa d'O Sol");
    expect(nomes("Ꮨ")).toBe("Décima Runa d'O Sol");
    expect(nomes("光")).toBe("Décima Terceira Runa d'O Sol");
    expect(nomes("ｻ")).toBe("Décima Sexta Runa d'O Sol");
    expect(nomes("𑢴")).toBe("Décima Nona Runa d'O Sol");
    expect(nomes("\uE006")).toBe("Terceira Runa d'O Julgamento");
    expect(nomes("🜏")).toBe("Décima Primeira Runa d'O Julgamento");
    expect(nomes("𑫏")).toBe("Décima Quarta Runa d'O Julgamento");
    expect(nomes("Ⴇ")).toBe("Décima Quinta Runa d'O Julgamento");
    expect(nomes("Ⴤ")).toBe("Décima Sexta Runa d'O Julgamento");
    expect(nomes("Ꮵ")).toBe("Décima Sétima Runa d'O Julgamento");
    expect(nomes("𑢿")).toBe("Vigésima Runa d'O Julgamento");
    expect(nomes("⑄")).toBe("Décima Runa d'O Mundo");
    expect(nomes("ク")).toBe("Décima Primeira Runa d'O Mundo");
    expect(nomes("Ⱌ")).toBe("Décima Quarta Runa d'O Mundo");
    expect(nomes("Ⰵ")).toBe("Décima Sétima Runa d'O Mundo");
    expect(nomes("∞")).toBe("Décima Nona Runa d'O Mundo");
  });
});

describe("a cor e o brilho de cada presença no mouse (02/12, Hover Runas.pdf)", () => {
  test("as cores do autor (algumas conferidas uma a uma) e os nomes em português dele", () => {
    const p = (n: number) => PRESENCAS[n]!;
    expect([p(1).cor, p(1).brilho]).toEqual(["#27a2f1", "#27a2f1"]);
    expect([p(2).pt, p(2).cor, p(2).brilho]).toEqual(["A Suma Sacerdotisa", "#ffffff", "#efe034"]);
    expect([p(7).pt, p(7).cor]).toEqual(["A Carruagem", "#8a28e5"]);
    // 02/12: o autor mudou A Morte, O Enforcado e O Mundo (cor e brilho iguais)
    expect([p(13).cor, p(13).brilho]).toEqual(["#870909", "#870909"]);
    expect([p(12).cor, p(12).brilho]).toEqual(["#116337", "#116337"]);
    expect([p(17).cor, p(17).brilho]).toEqual(["#c8d2ff", "#0e2cb0"]);
    expect([p(21).cor, p(21).brilho]).toEqual(["#66d426", "#66d426"]);
    expect(p(0).cor).toBeUndefined();
    for (const x of PRESENCAS.slice(1)) {
      expect(x.cor).toMatch(/^#[0-9a-f]{6}$/);
      expect(x.brilho).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
  test("o CSS (EstiloDoEditor.astro) tem uma regra por presença, com as mesmas cores, só para os botões do painel", () => {
    const css = readFileSync(join(RAIZ, "src/components/EstiloDoEditor.astro"), "utf8");
    const regras = [...css.matchAll(/\.c-emoji\[data-presenca="(\d+)"\] \{ --runa-cor: (#[0-9a-f]{6}); --runa-brilho: (#[0-9a-f]{6});( --runa-forca: 75%;)? \}/g)];
    expect(regras.map((m) => [Number(m[1]), m[2], m[3]])).toEqual(PRESENCAS.filter((p) => p.cor).map((p) => [p.numero, p.cor, p.brilho]));
    // 02/12: cor e brilho iguais = brilho um pouco mais fraco (75%); diferentes = brilho inteiro
    expect(regras.map((m) => Boolean(m[4]))).toEqual(PRESENCAS.filter((p) => p.cor).map((p) => p.cor === p.brilho));
    expect(css).toMatch(/color-mix\(in srgb, var\(--runa-brilho\) var\(--runa-forca\), transparent\)/);
    // a linha entre presenças não ocupa espaço (02/12): largura zero, desenhada por cima do vão
    expect(css).toMatch(/\.c-divisa \{[^}]*width: 0;[^}]*margin: 0;/);
  });
  test("só no painel: o texto do comentário continua um nó de texto só, mesmo com runas (pedido do autor de 02/12)", () => {
    const T = { spoiler: "s", gif: "g", imagem: "i", ampliar: "a" };
    const corpo = corpoDoComentario("eu ☼ tu ᛁ 🜾", "https://x.supabase.co", T);
    expect(corpo.childNodes).toHaveLength(1);
    expect(corpo.childNodes[0]?.nodeType).toBe(3);
    expect(corpo.querySelector("[data-presenca]")).toBeNull();
  });
});
