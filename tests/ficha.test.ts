// A página-porta da ficha de personagem (16/12/2026): /ficha/ só abre a ficha para a conta admin, baixando-a do balde privado.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { montarDocumento } from "../src/scripts/ficha/regras";

describe("montarDocumento (a ficha baixada do cofre vira um documento só)", () => {
  const html = '<html><head></head><body><script src="dados.js"></script><script>app()</script></body></html>';
  test("embute o dados.js no lugar do <script src> e põe o mapa dos ícones antes", () => {
    const doc = montarDocumento(html, "window.DADOS={a:1};", { Piromancia: "blob:x" });
    expect(doc).not.toContain('src="dados.js"');
    expect(doc).toContain('<script>window.__PRODUTOS={"Piromancia":"blob:x"};</script>\n<script>window.DADOS={a:1};</script>');
    expect(doc.indexOf("__PRODUTOS")).toBeLessThan(doc.indexOf("app()"));
  });
  test("um </script> dentro dos dados ou de um nome de ícone não fecha a tag antes da hora", () => {
    const doc = montarDocumento(html, 'x="</script><b>";', { "</script>": "blob:y" });
    expect(doc.match(/<\/script>/g)).toHaveLength(3); // o mapa dos ícones, o dados.js e o app()
    expect(doc).toContain('x="<\\/script><b>";');
  });
  test("$ e $& nos dados ficam como estão (replace com função)", () => {
    expect(montarDocumento(html, "a='$&$1';", {})).toContain("<script>a='$&$1';</script>");
  });
});

const dist = join(process.cwd(), process.env["HC_DIST"] ?? "dist");
describe.skipIf(!existsSync(join(dist, "ficha", "index.html")))("a página /ficha/ do site publicado", () => {
  const pagina = existsSync(join(dist, "ficha", "index.html")) ? readFileSync(join(dist, "ficha", "index.html"), "utf8") : "";
  test("fica fora dos buscadores e não traz nada da ficha (que mora no balde privado)", () => {
    expect(pagina).toContain('<meta name="robots" content="noindex, nofollow"');
    expect(pagina).toContain("data-ficha-quadro");
    expect(pagina).not.toMatch(/window\.DADOS|Pontos de Atributo|Girassóis/);
  });
  test("nenhum arquivo da ficha foi parar no site", () => {
    const tudo = (p: string): string[] => readdirSync(p, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tudo(join(p, e.name)) : [e.name]));
    expect(tudo(dist).filter((n) => n === "dados.js" || n === "ficha.html")).toEqual([]);
  });
});
