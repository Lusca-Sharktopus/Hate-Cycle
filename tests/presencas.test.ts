// As presenças e as runas (01/12/2026, pedido do autor): a planilha "Runas" do autor em src/scripts/comentarios/presencas.ts, a aba de
// runas do painel de emojis dos comentários (na ordem das presenças, com separadores) e a fonte própria "Hate Cycle Runas".
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { RUNES, RUNES_TEXT_PRES } from "../src/lib/runas";
import { GRUPOS_DE_EMOJIS } from "../src/scripts/comentarios/emojis";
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
  test("o nome do arquivo do autor vira a runa (para a skill hc-runas)", () => {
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
  test("começa com ✝ (a Primeira Runa d'A Sacerdotisa; a d'O Mago ainda não está no site), depois ✡︎, depois ᛁ", () => {
    expect(aba?.lista.slice(0, 3)).toEqual(["✝︎", "✡︎", "ᛁ"]);
    expect(blocos[0]?.presenca.en).toBe("The High Priestess");
    expect(blocos[1]?.runas.map((r) => r.simbolo)).toEqual(["ᛁ", "⚴︎", "ᚻ"]);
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
  test("os três desenhos próprios estão na aba", () => {
    expect(aba?.lista).toEqual(expect.arrayContaining(["", "𐤚", "☼"]));
  });
});

describe("a fonte própria Hate Cycle Runas", () => {
  test("só tem os três códigos dos desenhos (nenhuma letra), e o CSS do site diz o mesmo", () => {
    const cobertura = JSON.parse(readFileSync(join(RAIZ, "src/assets/fontes/runas/cobertura.json"), "utf8")) as { familia: string; glifos: string[] }[];
    expect(cobertura.find((c) => c.familia === "Hate Cycle Runas")?.glifos).toEqual(["263C", "E000", "1091A"]);
    const css = readFileSync(join(RAIZ, "src/styles/fontes-das-runas.css"), "utf8");
    expect(css).toMatch(/font-family: "Hate Cycle Runas";[^}]*unicode-range: U\+263C,U\+E000,U\+1091A;/);
  });
});
