// Hᴀᴛᴇ Cʏᴄʟᴇ — a função que manda as notificações dos avisos de comentário (01/12/2026, pedido do autor). Roda no Supabase (Edge
// Function, Deno).
//
// Os avisos em si o BANCO já escreveu, no instante em que cada comentário foi salvo (gatilho notify_new_comment da migração
// 20261201000000_avisos_de_comentarios.sql): "Fulano respondeu seu comentário em <página>" para o dono do comentário respondido e
// "Fulano comentou em <página>" para cada administrador. Eles aparecem no sino mesmo que esta função nunca rode. Ela só faz a parte
// do navegador: pega os avisos ainda não mandados, de QUALQUER pessoa (claim_comment_notifications, cada um uma vez só, mesmo com
// duas chamadas ao mesmo tempo), e manda a notificação para os aparelhos de quem recebe, no idioma em que cada aparelho foi ligado.
//
// Quem chama: o navegador de quem acabou de comentar (src/scripts/conta/novidades.ts → avisarDoComentario()). Se alguém comentar sem
// passar pelo site, o aviso dele sai na próxima chamada (o próximo comentário de qualquer pessoa). Do pedido ela não lê nada: só
// confere que veio de alguém logado (para ninguém de fora ficar chamando), e responde sempre só {"ok":true} (o que aconteceu fica no
// log da função, no painel do Supabase).
//
// Página que não existe no site no ar (não está no /<idioma>/paginas.json dos dois idiomas) não vira notificação (o aviso continua
// no sino). Título e endereço da página: o mesmo paginas.json.
//
// Segredos (Edge Functions → Secrets): VAPID_PRIVATE_KEY, o MESMO da função avisar-novidades (os segredos valem para todas as funções do
// projeto). SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o próprio Supabase põe. Guia do autor: docs/comentarios-supabase.md, seção 7b.
// "Verify JWT" desligado no painel: a função confere o login sozinha (abaixo), o que funciona com qualquer tipo de chave do projeto.
// regras.ts é uma CÓPIA byte a byte de src/scripts/conta/regrasDasNovidades.ts (tests/novidades.test.ts confere).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.117.2";
import webpush from "npm:web-push@3.6.7";
import {
  CHAVE_PUBLICA_DAS_NOTIFICACOES,
  chavesDaInscricaoValidas,
  enderecoDeNotificacaoPermitido,
  idDeConversaValido,
  lerPaginas,
  resumoDoComentario,
  textoDoAviso,
  type PaginaComComentarios,
} from "./regras.ts";

const SITE = "https://hatecycle.com";
const CONTATO = "mailto:lucas.blito@gmail.com";
/** Quantos avisos pendentes cada chamada pega (o resto fica para a próxima). */
const POR_CHAMADA = 50;
/**
 * Respostas do serviço do navegador que querem dizer "esta inscrição não existe mais". Só 404/410: 400, 401 e 403 também aparecem
 * quando a NOSSA chave está errada (segredo colado errado), e aí apagar as inscrições faria todo mundo perder as notificações.
 */
const RECUSA_DE_VEZ = new Set([404, 410]);
const TOKEN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function resposta(status: number, corpo: unknown = { ok: true }): Response {
  // 204 (a resposta ao OPTIONS) não pode ter corpo
  return new Response(status === 204 ? null : JSON.stringify(corpo), {
    status,
    headers: {
      "Content-Type": "application/json",
      // o site chama do navegador (hatecycle.com): o pedido de verificação (OPTIONS) precisa destas respostas
      "Access-Control-Allow-Origin": "https://hatecycle.com",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  });
}

async function paginasDo(lang: "pt" | "en"): Promise<Map<string, PaginaComComentarios>> {
  try {
    const r = await fetch(`${SITE}/${lang}/paginas.json`, { signal: AbortSignal.timeout(8000) });
    return r.ok ? lerPaginas(await r.json()) : new Map();
  } catch {
    return new Map();
  }
}

interface Aviso {
  user_id: string;
  kind: "reply" | "comment";
  comment_id: number;
  page_id: string;
  body: string;
  author_name: string | null;
  can_push: boolean;
}

Deno.serve(async (pedido) => {
  if (pedido.method === "OPTIONS") return resposta(204);
  if (pedido.method !== "POST") return resposta(405, { ok: false });
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const privada = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
  if (!url || !servico) {
    console.error("avisar-comentario: falta SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY");
    return resposta(500, { ok: false });
  }
  const sb = createClient(url, servico, { auth: { persistSession: false, autoRefreshToken: false } });

  // só quem está logado chama (token com cara de JWT antes de perguntar ao servidor de login)
  const token = (pedido.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!TOKEN.test(token)) return resposta(401, { ok: false });
  const quem = await sb.auth.getUser(token);
  if (quem.error || !quem.data.user?.id) return resposta(401, { ok: false });

  // sem a chave privada (ou com uma que nem serve) não dá para mandar nada: os avisos ficam só no sino e continuam pendentes até o
  // segredo certo existir (a chave é conferida ANTES de pegar os pendentes, para nenhum se perder)
  if (!privada) {
    console.warn("avisar-comentario: falta o segredo VAPID_PRIVATE_KEY");
    return resposta(200);
  }
  try {
    webpush.setVapidDetails(CONTATO, CHAVE_PUBLICA_DAS_NOTIFICACOES, privada);
  } catch (e) {
    console.error("avisar-comentario: o segredo VAPID_PRIVATE_KEY não é uma chave válida:", (e as Error).message);
    return resposta(200);
  }

  // o envio continua depois da resposta (o navegador de quem comentou não precisa esperar, e fechar a aba não corta o envio)
  const trabalho = mandarPendentes(sb);
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (runtime) runtime.waitUntil(trabalho);
  else await trabalho;
  return resposta(200);
});

async function mandarPendentes(sb: SupabaseClient): Promise<void> {
  const pegos = await sb.rpc("claim_comment_notifications", { limite: POR_CHAMADA });
  if (pegos.error) {
    console.error("avisar-comentario: claim_comment_notifications:", pegos.error.message);
    return;
  }
  const avisos = ((pegos.data ?? []) as Aviso[]).filter((a) => a.can_push && idDeConversaValido(a.page_id) && typeof a.body === "string");
  if (!avisos.length) return;

  const paginas = { pt: await paginasDo("pt"), en: await paginasDo("en") };
  const existentes = avisos.filter((a) => paginas.pt.has(a.page_id) || paginas.en.has(a.page_id));
  if (!existentes.length) return;

  const aparelhos = await sb.from("push_subscriptions").select("endpoint, p256dh, auth, lang, user_id").in("user_id", [...new Set(existentes.map((a) => a.user_id))]);
  if (aparelhos.error) {
    console.error("avisar-comentario: push_subscriptions:", aparelhos.error.message);
    return;
  }
  let enviadas = 0;
  const removidas = new Set<string>();
  const tarefas: (() => Promise<void>)[] = [];
  for (const s of (aparelhos.data ?? []) as { endpoint: string; p256dh: string; auth: string; lang: string; user_id: string }[]) {
    if (!enderecoDeNotificacaoPermitido(s.endpoint) || !chavesDaInscricaoValidas(s.p256dh, s.auth)) {
      removidas.add(s.endpoint);
      continue;
    }
    const lang = s.lang === "pt" ? "pt" : "en";
    const outro = lang === "pt" ? "en" : "pt";
    for (const a of existentes.filter((x) => x.user_id === s.user_id)) {
      // a página no idioma do aparelho; se ela só existe no outro idioma, a do outro
      const p = paginas[lang].get(a.page_id) ?? paginas[outro].get(a.page_id);
      if (!p) continue;
      const t = textoDoAviso(a.kind, lang, a.author_name ?? "", p.titulo, resumoDoComentario(a.body, lang));
      // a etiqueta é a da página: vários avisos da mesma conversa ficam numa notificação só (a mais recente) no aparelho
      const conteudo = { titulo: t.titulo, corpo: t.corpo, url: `${p.url}#comentarios`, id: `c/${a.page_id}` };
      tarefas.push(async () => {
        if (removidas.has(s.endpoint)) return;
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(conteudo), { TTL: 60 * 60 * 24 * 3, urgency: "normal" });
          enviadas++;
        } catch (e) {
          const status = (e as { statusCode?: unknown }).statusCode;
          const codigo = (e as { code?: unknown }).code;
          // inscrição que não existe mais (404/410) = sai; erro de rede = fica; chave do aparelho que nem cifra = sai
          const deRede = typeof codigo === "string" && /^E[A-Z_]+$/.test(codigo) && !codigo.startsWith("ERR_");
          if (typeof status === "number") {
            if (RECUSA_DE_VEZ.has(status)) removidas.add(s.endpoint);
            else console.warn("avisar-comentario: o serviço do navegador recusou com", status);
          } else if (!deRede) removidas.add(s.endpoint);
        }
      });
    }
  }
  for (let i = 0; i < tarefas.length; i += 10) await Promise.all(tarefas.slice(i, i + 10).map((t) => t()));
  if (removidas.size) await sb.from("push_subscriptions").delete().in("endpoint", [...removidas]);
  console.log(`avisar-comentario: ${existentes.length} avisos, ${enviadas} notificações, ${removidas.size} inscrições removidas`);
}
