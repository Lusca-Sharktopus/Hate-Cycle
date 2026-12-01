// Hᴀᴛᴇ Cʏᴄʟᴇ — a função que avisa dos comentários (01/12/2026, pedido do autor). Roda no Supabase (Edge Function, Deno), chamada pelo
// navegador de quem ACABOU de comentar (src/scripts/conta/novidades.ts → avisarDoComentario(), depois que a caixa de comentários salvou).
//
// Quem chama só diz a página (o ID da conversa). A função descobre o resto sozinha, com a chave de serviço, e nunca confia no pedido:
//   1. quem é a pessoa (o token de login dela; sem login válido = 401);
//   2. os comentários DELA naquela página, de agora há pouco (3 minutos), não apagados, que ainda não foram avisados
//      (public.comment_notified: cada comentário é avisado uma vez só, mesmo com duas chamadas ao mesmo tempo);
//   3. quem deve ser avisado: o dono do comentário respondido ("Fulano respondeu seu comentário em <página>") e todo administrador
//      (profiles.is_admin; "Fulano comentou em <página>"), nunca a própria pessoa;
//   4. grava o aviso de cada um em public.notifications (o sino) e manda a notificação do navegador para os aparelhos deles, no idioma em
//      que cada aparelho foi ligado. Título e endereço da página: /<idioma>/paginas.json do site no ar.
//
// Segredos (Edge Functions → Secrets): VAPID_PRIVATE_KEY, o MESMO da função avisar-novidades (os segredos valem para todas as funções do
// projeto). SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o próprio Supabase põe. Guia do autor: docs/comentarios-supabase.md, seção 7.
// "Verify JWT" desligado no painel: a função confere o login sozinha (passo 1), que funciona com qualquer tipo de chave do projeto.
// regras.ts é uma CÓPIA byte a byte de src/scripts/conta/regrasDasNovidades.ts (tests/novidades.test.ts confere).
import { createClient } from "npm:@supabase/supabase-js@2.117.2";
import webpush from "npm:web-push@3.6.7";
import {
  CHAVE_PUBLICA_DAS_NOTIFICACOES,
  chavesDaInscricaoValidas,
  enderecoDeNotificacaoPermitido,
  enderecoDoAviso,
  idDeConversaValido,
  lerPaginas,
  resumoDoComentario,
  textoDoAviso,
  type PaginaComComentarios,
  type TipoDeAviso,
} from "./regras.ts";

const SITE = "https://hatecycle.com";
const CONTATO = "mailto:lucas.blito@gmail.com";
/** Até quanto tempo depois de salvo um comentário ainda é avisado (o navegador chama logo depois de salvar). */
const JANELA_MS = 3 * 60 * 1000;
/** Respostas do serviço do navegador que querem dizer "esta inscrição não serve mais". */
const RECUSA_DE_VEZ = new Set([400, 401, 403, 404, 410]);

function resposta(corpo: unknown, status = 200): Response {
  // 204 (a resposta ao OPTIONS) não pode ter corpo
  return new Response(status === 204 ? null : JSON.stringify(corpo), {
    status,
    headers: {
      "Content-Type": "application/json",
      // o site chama do navegador (hatecycle.com): o pedido de verificação (OPTIONS) precisa destas respostas
      "Access-Control-Allow-Origin": "https://hatecycle.com",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      Vary: "Origin",
    },
  });
}

const paginasPorIdioma = new Map<string, Promise<Map<string, PaginaComComentarios>>>();
function paginasDo(lang: string): Promise<Map<string, PaginaComComentarios>> {
  const idioma = lang === "pt" ? "pt" : "en";
  let p = paginasPorIdioma.get(idioma);
  if (!p) {
    p = fetch(`${SITE}/${idioma}/paginas.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then(lerPaginas, () => new Map());
    paginasPorIdioma.set(idioma, p);
  }
  return p;
}

Deno.serve(async (pedido) => {
  if (pedido.method === "OPTIONS") return resposta(null, 204);
  if (pedido.method !== "POST") return resposta({ erro: "use POST" }, 405);
  paginasPorIdioma.clear();
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const privada = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
  if (!url || !servico) return resposta({ erro: "configuração" }, 500);
  const sb = createClient(url, servico, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1. quem é
  const token = (pedido.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const quem = token ? await sb.auth.getUser(token) : null;
  const eu = quem && !quem.error ? quem.data.user?.id : undefined;
  if (!eu) return resposta({ erro: "login" }, 401);
  let pagina = "";
  try {
    const corpo = await pedido.json();
    if (corpo && idDeConversaValido(corpo.page_id)) pagina = corpo.page_id;
  } catch {
    /* sem corpo */
  }
  if (!pagina) return resposta({ erro: "page_id" }, 400);

  // 2. os comentários dela, de agora há pouco, ainda não avisados
  const meus = await sb
    .from("comments")
    .select("id, parent_id, body")
    .eq("user_id", eu)
    .eq("page_id", pagina)
    .is("deleted_at", null)
    .gte("created_at", new Date(Date.now() - JANELA_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(5);
  if (meus.error) return resposta({ erro: meus.error.message }, 500);
  const candidatos = (meus.data ?? []) as { id: number; parent_id: number | null; body: string }[];
  if (!candidatos.length) return resposta({ avisados: 0 });
  const reserva = await sb.from("comment_notified").upsert(candidatos.map((c) => ({ comment_id: c.id })), { onConflict: "comment_id", ignoreDuplicates: true }).select("comment_id");
  if (reserva.error) return resposta({ erro: reserva.error.message }, 500);
  const meusIds = new Set(((reserva.data ?? []) as { comment_id: number }[]).map((r) => r.comment_id));
  const comentarios = candidatos.filter((c) => meusIds.has(c.id));
  if (!comentarios.length) return resposta({ avisados: 0 });

  // 3. quem deve ser avisado
  const [admins, eles] = await Promise.all([sb.from("profiles").select("id").eq("is_admin", true), sb.from("profiles").select("display_name").eq("id", eu).maybeSingle()]);
  const nome = typeof eles.data?.display_name === "string" ? eles.data.display_name : "";
  const idsDosAdmins = ((admins.data ?? []) as { id: string }[]).map((a) => a.id).filter((id) => id !== eu);
  const avisos: { user_id: string; kind: TipoDeAviso; comment_id: number; page_id: string; body: string }[] = [];
  for (const c of comentarios) {
    const para = new Map<string, TipoDeAviso>();
    if (c.parent_id) {
      const pai = await sb.from("comments").select("user_id, deleted_at").eq("id", c.parent_id).maybeSingle();
      const dono = pai.data && !pai.data.deleted_at ? pai.data.user_id : null;
      if (typeof dono === "string" && dono !== eu) para.set(dono, "reply");
    }
    for (const id of idsDosAdmins) if (!para.has(id)) para.set(id, "comment");
    for (const [user_id, kind] of para) avisos.push({ user_id, kind, comment_id: c.id, page_id: pagina, body: c.body });
  }
  if (!avisos.length) return resposta({ avisados: 0 });

  // 4. o sino de cada um…
  const gravados = await sb
    .from("notifications")
    .upsert(avisos.map(({ user_id, kind, comment_id, page_id }) => ({ user_id, kind, comment_id, page_id })), { onConflict: "user_id,comment_id", ignoreDuplicates: true });
  if (gravados.error) return resposta({ erro: gravados.error.message }, 500);
  // …e a notificação do navegador (sem a chave privada, só o sino)
  if (!privada) return resposta({ avisados: avisos.length, enviadas: 0, aviso: "falta o segredo VAPID_PRIVATE_KEY" });
  webpush.setVapidDetails(CONTATO, CHAVE_PUBLICA_DAS_NOTIFICACOES, privada);
  const aparelhos = await sb.from("push_subscriptions").select("endpoint, p256dh, auth, lang, user_id").in("user_id", [...new Set(avisos.map((a) => a.user_id))]);
  if (aparelhos.error) return resposta({ erro: aparelhos.error.message }, 500);
  let enviadas = 0;
  const removidas = new Set<string>();
  const tarefas: (() => Promise<void>)[] = [];
  for (const s of (aparelhos.data ?? []) as { endpoint: string; p256dh: string; auth: string; lang: string; user_id: string }[]) {
    if (!enderecoDeNotificacaoPermitido(s.endpoint) || !chavesDaInscricaoValidas(s.p256dh, s.auth)) {
      removidas.add(s.endpoint);
      continue;
    }
    for (const a of avisos.filter((x) => x.user_id === s.user_id)) {
      tarefas.push(async () => {
        if (removidas.has(s.endpoint)) return;
        const paginas = await paginasDo(s.lang);
        const lang = s.lang === "pt" ? "pt" : "en";
        const t = textoDoAviso(a.kind, lang, nome, paginas.get(a.page_id)?.titulo ?? "", resumoDoComentario(a.body, lang));
        const conteudo = { titulo: t.titulo, corpo: t.corpo, url: enderecoDoAviso(lang, a.page_id, paginas), id: `c/${a.comment_id}` };
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(conteudo), { TTL: 60 * 60 * 24 * 3, urgency: "normal" });
          enviadas++;
        } catch (e) {
          const status = (e as { statusCode?: unknown }).statusCode;
          const codigo = (e as { code?: unknown }).code;
          // as mesmas regras da avisar-novidades: recusa de vez = sai; erro de rede = fica; chave que nem cifra = sai
          const deRede = typeof codigo === "string" && /^E[A-Z_]+$/.test(codigo) && !codigo.startsWith("ERR_");
          if (typeof status === "number" ? RECUSA_DE_VEZ.has(status) : !deRede) removidas.add(s.endpoint);
        }
      });
    }
  }
  for (let i = 0; i < tarefas.length; i += 10) await Promise.all(tarefas.slice(i, i + 10).map((t) => t()));
  if (removidas.size) await sb.from("push_subscriptions").delete().in("endpoint", [...removidas]);
  return resposta({ avisados: avisos.length, enviadas, removidas: removidas.size });
});
