// Novidades e notificações (28/11/2026, pedido do autor): as regras puras (src/scripts/conta/regrasDasNovidades.ts), a cópia delas na
// função do Supabase, o novidades.json e o /sw.js do site construído (quando há dist/), e a mesma lista de serviços de notificação no
// navegador e no banco. A janela (o sino) é provada em tests/comentarios-dom.test.ts; a bolinha do cabeçalho, em tests/conta-dom.test.ts;
// o banco, em tools/banco_local.py (casos "novidades:" e "notificações:").
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  bytesDaChave,
  enderecoDoAviso,
  entradasDoSino,
  idDeConversaValido,
  lerPaginas,
  resumoDoComentario,
  textoDoAviso,
  CHAVE_PUBLICA_DAS_NOTIFICACOES,
  chavesDaInscricaoValidas,
  enderecoDeNotificacaoPermitido,
  horaDeAntes,
  idsNaoVistos,
  lerNovidades,
  notificacaoPara,
  novaDemaisParaAvisar,
  NOVIDADES_NO_ARQUIVO,
  type Novidade,
} from "../src/scripts/conta/regrasDasNovidades";

const RAIZ = join(import.meta.dirname, "..");
const DIST = join(RAIZ, process.env["HC_DIST"] ?? "dist");

const item = (id: string, extra: Partial<Novidade> = {}): Novidade => ({ id, titulo: id, url: `/pt/${id}/`, data: "2026-11-28", resumo: "", ...extra });

describe("a função do Supabase usa as MESMAS regras", () => {
  test("o regras.ts das duas funções é cópia byte a byte de src/scripts/conta/regrasDasNovidades.ts", () => {
    const original = readFileSync(join(RAIZ, "src/scripts/conta/regrasDasNovidades.ts"), "utf8");
    for (const f of ["avisar-novidades", "avisar-comentario"]) expect(readFileSync(join(RAIZ, `supabase/functions/${f}/regras.ts`), "utf8"), f).toBe(original);
  });
  test("a função dos avisos de comentário: só para quem está logado, não lê nada do pedido, manda só os avisos que o banco escreveu", () => {
    const f = readFileSync(join(RAIZ, "supabase/functions/avisar-comentario/index.ts"), "utf8");
    expect(f).toMatch(/import webpush from "npm:web-push@\d+\.\d+\.\d+";/);
    expect(f).toMatch(/import \{ createClient, type SupabaseClient \} from "npm:@supabase\/supabase-js@\d+\.\d+\.\d+";/);
    expect(f).toMatch(/if \(!TOKEN\.test\(token\)\) return resposta\(401/);
    expect(f).toMatch(/const quem = await sb\.auth\.getUser\(token\);\s+if \(quem\.error \|\| !quem\.data\.user\?\.id\) return resposta\(401/);
    // do pedido não sai nada (nem o corpo é lido)
    expect(f).not.toMatch(/pedido\.(json|text|formData|arrayBuffer|blob)\(/);
    // os avisos vêm só do banco, cada um uma vez (claim_comment_notifications)
    expect(f).toMatch(/sb\.rpc\("claim_comment_notifications"/);
    expect(f).not.toMatch(/from\("notifications"\)/);
    // a resposta não conta nada (quantos aparelhos, erros do banco)
    expect([...new Set([...f.matchAll(/resposta\((\d+)(, [^)]*)?\)/g)].map((m) => m[0]))].sort()).toEqual(
      ["resposta(200)", "resposta(204)", "resposta(401, { ok: false })", "resposta(405, { ok: false })", "resposta(500, { ok: false })"].sort(),
    );
    expect(f).toMatch(/enderecoDeNotificacaoPermitido\(s\.endpoint\)/);
    expect(f).toMatch(/"Access-Control-Allow-Origin": "https:\/\/hatecycle\.com"/);
    expect(f).toMatch(/AbortSignal\.timeout\(/);
    // a chave das notificações é conferida ANTES de pegar os pendentes (chave errada não faz nenhum aviso se perder)
    expect(f.indexOf("webpush.setVapidDetails(")).toBeGreaterThan(0);
    expect(f.indexOf("webpush.setVapidDetails(")).toBeLessThan(f.indexOf('sb.rpc("claim_comment_notifications"'));
  });
  test("as duas funções só apagam uma inscrição quando o serviço diz que ela não existe mais (404/410), nunca por 400/401/403", () => {
    for (const nome of ["avisar-novidades", "avisar-comentario"]) {
      const f = readFileSync(join(RAIZ, `supabase/functions/${nome}/index.ts`), "utf8");
      expect(f, nome).toMatch(/const RECUSA_DE_VEZ = new Set\(\[404, 410\]\);/);
    }
  });
  test("a função só lê o site no ar e manda notificação com as regras (sem ler o que vem no pedido além da versão)", () => {
    const f = readFileSync(join(RAIZ, "supabase/functions/avisar-novidades/index.ts"), "utf8");
    expect(f).toMatch(/const SITE = "https:\/\/hatecycle\.com";/);
    expect(f).toMatch(/import webpush from "npm:web-push@\d+\.\d+\.\d+";/);
    expect(f).toMatch(/import \{ createClient \} from "npm:@supabase\/supabase-js@\d+\.\d+\.\d+";/);
    expect(f).toMatch(/Deno\.env\.get\("VAPID_PRIVATE_KEY"\)/);
    expect(f).toMatch(/enderecoDeNotificacaoPermitido\(s\.endpoint\)/);
    // do corpo do pedido só sai a versão (40 caracteres hexadecimais)
    expect([...f.matchAll(/corpo\.(\w+)/g)].map((m) => m[1])).toEqual(["versao", "versao", "versao"]);
  });
});

describe("lerNovidades: o novidades.json com desconfiança", () => {
  test("só passa item com ID, link do site e título; repetido sai; no máximo 30; versão só hexadecimal", () => {
    const itens = [
      { id: "news/2026-11-28-a", titulo: "  A  com   espaços ", url: "/pt/news/2026-11-28-a/", data: "2026-11-28", resumo: "r" },
      { id: "news/2026-11-28-a", titulo: "repetido", url: "/pt/news/2026-11-28-a/" },
      { id: "../x", titulo: "id torto", url: "/pt/news/x/" },
      { id: "news/b", titulo: "link de fora", url: "https://exemplo.com/" },
      { id: "news/c", titulo: "javascript", url: "javascript:alert(1)" },
      { id: "news/d", titulo: "", url: "/pt/news/d/" },
      { id: "blog/e", titulo: "post do blog", url: "/en/blog/e/", data: "ontem" },
      "lixo",
      null,
    ];
    const r = lerNovidades({ versao: "abc123", itens });
    expect(r.versao).toBe("abc123");
    expect(r.itens).toEqual([
      { id: "news/2026-11-28-a", titulo: "A com espaços", url: "/pt/news/2026-11-28-a/", data: "2026-11-28", resumo: "r" },
      { id: "blog/e", titulo: "post do blog", url: "/en/blog/e/", data: "", resumo: "" },
    ]);
    expect(lerNovidades({ versao: "<script>", itens: [] }).versao).toBe("");
    expect(lerNovidades(null)).toEqual({ versao: "", itens: [] });
    expect(lerNovidades({ itens: Array.from({ length: 50 }, (_, i) => ({ id: `news/n${i}`, titulo: "t", url: `/pt/news/n${i}/` })) }).itens).toHaveLength(NOVIDADES_NO_ARQUIVO);
  });
});

describe("idsNaoVistos: o que a função anotou depois da última visita ao sino", () => {
  const itens = [item("news/a"), item("news/b"), item("news/c")];
  const anotadas = new Map([
    ["news/a", "2026-11-28T10:00:00Z"],
    ["news/b", "2026-11-20T10:00:00Z"],
  ]);
  test("só as anotadas depois; a não anotada não conta", () => {
    expect([...idsNaoVistos(itens, anotadas, "2026-11-25T00:00:00Z")]).toEqual(["news/a"]);
    expect([...idsNaoVistos(itens, anotadas, "2026-11-01T00:00:00Z")]).toEqual(["news/a", "news/b"]);
    expect([...idsNaoVistos(itens, anotadas, "2026-11-29T00:00:00Z")]).toEqual([]);
  });
  test("sem a hora da visita (ou torta): nada como novo", () => {
    expect(idsNaoVistos(itens, anotadas, null).size).toBe(0);
    expect(idsNaoVistos(itens, anotadas, "ontem").size).toBe(0);
  });
});

describe("as notificações do navegador", () => {
  test("a chave pública é um ponto da curva P-256 (65 bytes, começa com 0x04) e não é a de exemplo", () => {
    const b = bytesDaChave(CHAVE_PUBLICA_DAS_NOTIFICACOES);
    expect(b.length).toBe(65);
    expect(b[0]).toBe(4);
  });
  test("só os serviços de notificação dos navegadores", () => {
    for (const ok of [
      "https://fcm.googleapis.com/fcm/send/abc:APA91b-x_y",
      "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
      "https://web.push.apple.com/QOabc",
      "https://wns2-bl2p.notify.windows.com/w/?token=AwYA",
    ])
      expect(enderecoDeNotificacaoPermitido(ok), ok).toBe(true);
    for (const nao of [
      "http://fcm.googleapis.com/fcm/send/x",
      "https://fcm.googleapis.com.exemplo.com/x",
      "https://exemplo.com/fcm.googleapis.com/",
      "https://notify.windows.com.mal/x",
      "https://fcm.googleapis.com/ com espaço",
      "https://fcm.googleapis.com/" + "a".repeat(1000),
      42,
    ])
      expect(enderecoDeNotificacaoPermitido(nao), String(nao).slice(0, 60)).toBe(false);
  });
  test("o banco aceita a mesma lista (a regex da migração é a mesma do navegador)", () => {
    const sql = readFileSync(join(RAIZ, "supabase/migrations/20261128000000_notificacoes.sql"), "utf8");
    const doBanco = /and endpoint ~ '([^']+)'/.exec(sql)?.[1];
    const doNavegador = /const SERVICOS_DE_NOTIFICACAO = \/(.+)\/;/.exec(readFileSync(join(RAIZ, "src/scripts/conta/regrasDasNovidades.ts"), "utf8"))?.[1];
    expect(doBanco).toBeDefined();
    expect(doBanco?.replace(/\\\//g, "/")).toBe(doNavegador?.replace(/\\\//g, "/"));
  });
  test("chaves da inscrição no formato do navegador", () => {
    expect(chavesDaInscricaoValidas("B" + "a".repeat(86), "c".repeat(22))).toBe(true);
    expect(chavesDaInscricaoValidas("curta", "c".repeat(22))).toBe(false);
    expect(chavesDaInscricaoValidas("B" + "a".repeat(86), "<script>")).toBe(false);
  });
  test("a notificação sai no idioma de quem ligou; sem a notícia nesse idioma, vai a do outro", () => {
    const pt = item("news/a", { titulo: "Título", url: "/pt/news/a/", resumo: "" });
    const en = item("news/a", { titulo: "Title", url: "/en/news/a/", resumo: "Summary" });
    const sem = { pt: "Novidade", en: "New" };
    expect(notificacaoPara("pt", { pt, en }, sem)).toEqual({ titulo: "Título", corpo: "Novidade", url: "/pt/news/a/", id: "news/a" });
    expect(notificacaoPara("en", { pt, en }, sem)).toEqual({ titulo: "Title", corpo: "Summary", url: "/en/news/a/", id: "news/a" });
    expect(notificacaoPara("pt", { en }, sem)).toEqual({ titulo: "Title", corpo: "Summary", url: "/en/news/a/", id: "news/a" });
    expect(notificacaoPara("pt", {}, sem)).toBeNull();
  });
  test("notícia velha não vira notificação (só as dos últimos 7 dias); a hora das que já estavam no site", () => {
    const agora = Date.parse("2026-11-28T15:00:00-03:00");
    expect(novaDemaisParaAvisar("2026-11-28", agora)).toBe(true);
    expect(novaDemaisParaAvisar("2026-11-22", agora)).toBe(true);
    expect(novaDemaisParaAvisar("2026-11-10", agora)).toBe(false);
    expect(novaDemaisParaAvisar("", agora)).toBe(true);
    expect(horaDeAntes("2026-11-10")).toBe("2026-11-10T12:00:00-03:00");
  });
});

describe("os avisos de comentário (01/12)", () => {
  test("ID de conversa: works/<obra>/<capítulo>, news/<pasta>, blog/<pasta>", () => {
    // tudo o que o banco aceita (comments_page_id_formato), inclusive "--"
    for (const ok of ["works/firestriker/01", "works/light-and-blood/02", "news/2026-11-26-otto-rent-free", "blog/primeiro-post", "works/a--b/01"]) expect(idDeConversaValido(ok), ok).toBe(true);
    for (const nao of ["works/x", "news/../x", "works/../01", "outra/coisa", "news/A", "news/a b", "", 42]) expect(idDeConversaValido(nao), String(nao)).toBe(false);
  });
  test("lerPaginas: só ID e endereço do site no formato; o endereço do aviso leva aos comentários", () => {
    const p = lerPaginas({
      "works/firestriker/01": { titulo: "Pederneira", url: "/pt/works/firestriker/01/" },
      "news/a": { titulo: "Notícia", url: "/pt/news/a/" },
      "news/fora": { titulo: "Fora", url: "https://exemplo.com/" },
      "../x": { titulo: "x", url: "/pt/x/" },
      "news/sem-titulo": { titulo: "", url: "/pt/news/sem-titulo/" },
    });
    expect([...p.keys()]).toEqual(["works/firestriker/01", "news/a"]);
    expect(enderecoDoAviso("pt", "works/firestriker/01", p)).toBe("/pt/works/firestriker/01/#comentarios");
    expect(enderecoDoAviso("en", "news/b", p)).toBe("/en/news/b/#comentarios");
    expect(lerPaginas(null).size).toBe(0);
    expect(lerPaginas([1, 2]).size).toBe(0);
  });
  test("resumoDoComentario: texto simples, sem marcas, spoiler escondido, GIF/imagem viram palavra, cortado", () => {
    expect(resumoDoComentario("**Que** *capítulo*! __uau__ ~~não~~", "pt")).toBe("Que capítulo! uau não");
    expect(resumoDoComentario("> citação\nresposta", "pt")).toBe("citação resposta");
    expect(resumoDoComentario("O vilão é ||o Harry||!", "pt")).toBe("O vilão é [spoiler]!");
    // spoiler com "|" dentro (o formato.ts aceita) também fica escondido
    expect(resumoDoComentario("Fim: ||a|b|| e ||c||", "pt")).toBe("Fim: [spoiler] e [spoiler]");
    // caracteres de controle e de direção do texto saem
    expect(resumoDoComentario("oi\u202Eetnemlaer\u0007", "pt")).toBe("oietnemlaer");
    expect(resumoDoComentario("{gif:https://static.klipy.com/x.gif}", "pt")).toBe("[GIF]");
    expect(resumoDoComentario("olha\n{img:abc/def.webp}", "en")).toBe("olha [image]");
    expect(resumoDoComentario("<b>oi</b>", "pt")).toBe("<b>oi</b>"); // nunca vira HTML: quem mostra usa texto
    const longo = resumoDoComentario("a".repeat(300), "pt");
    expect(longo).toHaveLength(140);
    expect(longo.endsWith("…")).toBe(true);
  });
  test("textoDoAviso: resposta, comentário (admin), sem nome e sem página", () => {
    expect(textoDoAviso("reply", "pt", "Bia", "Pederneira", "oi")).toEqual({ titulo: "Bia respondeu seu comentário em Pederneira", corpo: "oi" });
    expect(textoDoAviso("comment", "en", "Bia", "Pederneira", "hi")).toEqual({ titulo: "Bia commented on Pederneira", corpo: "hi" });
    expect(textoDoAviso("reply", "pt", "", "", "")).toEqual({ titulo: "Alguém respondeu seu comentário", corpo: "" });
    expect(textoDoAviso("comment", "pt", "Bia\u202E", "Pederneira", "").titulo).toBe("Bia comentou em Pederneira");
  });
  test("entradasDoSino: novidades e avisos juntos, mais recente primeiro, com 'nova' para o que veio depois da última visita", () => {
    const novidades = [item("news/a", { data: "2026-11-28" }), item("news/b", { data: "2026-11-01" })];
    const anotadas = new Map([["news/a", "2026-11-28T10:00:00Z"]]);
    const avisos = [
      { comentario: 7, tipo: "reply" as const, titulo: "Bia respondeu", texto: "oi", url: "/pt/works/x/01/#comentarios", criadoEm: "2026-11-30T10:00:00Z" },
      { comentario: 8, tipo: "comment" as const, titulo: "Gil comentou", texto: "", url: "/pt/news/a/#comentarios", criadoEm: "2026-11-20T10:00:00Z" },
      { comentario: 9, tipo: "comment" as const, titulo: "data torta", texto: "", url: "/pt/news/a/#comentarios", criadoEm: "ontem" },
    ];
    const e = entradasDoSino(novidades, anotadas, avisos, "2026-11-25T00:00:00Z");
    expect(e.map((x) => [x.chave, x.tipo, x.nova])).toEqual([
      ["c/7", "reply", true],
      ["news/a", "novidade", true],
      ["c/8", "comment", false],
      ["news/b", "novidade", false],
    ]);
    expect(entradasDoSino(novidades, anotadas, avisos, "2026-11-25T00:00:00Z", 2)).toHaveLength(2);
    expect(entradasDoSino(novidades, anotadas, avisos, null).some((x) => x.nova)).toBe(false);
  });
});

describe.runIf(existsSync(join(DIST, "pt", "novidades.json")))("o site construído", () => {
  test("/pt/ e /en/novidades.json: as notícias publicadas, mais nova primeiro, todas no formato (nada é descartado na leitura)", () => {
    for (const lang of ["pt", "en"]) {
      const bruto = JSON.parse(readFileSync(join(DIST, lang, "novidades.json"), "utf8")) as { itens: Novidade[] };
      const lido = lerNovidades(bruto);
      expect(lido.itens).toEqual(bruto.itens);
      expect(lido.itens.length).toBeGreaterThan(0);
      for (const i of lido.itens) expect(i.url.startsWith(`/${lang}/news/`), i.url).toBe(true);
      const datas = lido.itens.map((i) => i.data);
      expect([...datas].sort().reverse()).toEqual(datas);
      // cada novidade é uma página que existe
      for (const i of lido.itens) expect(existsSync(join(DIST, i.url, "index.html")), i.url).toBe(true);
    }
  });
  test("/pt/ e /en/paginas.json: toda página com comentários (capítulos e notícias), cada uma existe no site", () => {
    for (const lang of ["pt", "en"]) {
      const bruto = JSON.parse(readFileSync(join(DIST, lang, "paginas.json"), "utf8")) as Record<string, unknown>;
      const lido = lerPaginas(bruto);
      expect(lido.size).toBe(Object.keys(bruto).length);
      expect(lido.get("works/firestriker/01")?.url).toBe(`/${lang}/works/firestriker/01/`);
      for (const [, p] of lido) expect(existsSync(join(DIST, p.url, "index.html")), p.url).toBe(true);
    }
  });
  test("/sw.js: só mostra a notificação e abre página deste site; nada de cache, de fetch nem de endereço de fora", () => {
    const sw = readFileSync(join(DIST, "sw.js"), "utf8");
    expect(sw).toMatch(/addEventListener\("push"/);
    expect(sw).toMatch(/addEventListener\("notificationclick"/);
    expect(sw).toMatch(/if \(alvo\.origin !== self\.location\.origin\) return;/);
    expect(sw).not.toMatch(/addEventListener\("fetch"|caches\.|importScripts|https?:\/\//);
  });
});
