// As novidades e as notificações no navegador (28/11/2026, pedido do autor; só no site novo). Usado pela janela da conta (o sino ao lado
// da lixeira, src/scripts/comentarios/conta.ts) e pelo botão da conta do cabeçalho (a bolinha, ./painel.ts). Regras puras e formato dos
// dados: ./regrasDasNovidades.ts. Banco: supabase/migrations/20261128000000_notificacoes.sql.
//
//   carregarNovidades()  as linhas do sino: as novidades do idioma (/<idioma>/novidades.json) e, desde 01/12, os avisos de comentário
//                        da pessoa (public.notifications: resposta a um comentário dela; para o administrador, todo comentário novo),
//                        com as que ela ainda não viu (anotadas depois da última vez que ela abriu o sino, my_notifications_seen)
//   marcarVistas()       abriu o sino: tudo conta como visto (mark_notifications_seen) e a bolinha some em toda parte (EVENTO_VISTAS)
//   avisarDoComentario() acabou de comentar: pede à função do Supabase avisar-comentario para avisar quem deve ser avisado
//   estadoDoAparelho(), ligarNotificacoes(), desligarNotificacoes()   o botão "receber notificações neste aparelho"
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  bytesDaChave,
  CHAVE_PUBLICA_DAS_NOTIFICACOES,
  chavesDaInscricaoValidas,
  enderecoDeNotificacaoPermitido,
  enderecoDoAviso,
  entradasDoSino,
  idDeConversaValido,
  lerNovidades,
  lerPaginas,
  resumoDoComentario,
  textoDoAviso,
  type AvisoResolvido,
  type EntradaDoSino,
} from "./regrasDasNovidades";

/** Avisado no document quando a pessoa abre o sino (a bolinha do botão do cabeçalho some). */
export const EVENTO_VISTAS = "hc-novidades-vistas";

export interface Novidades {
  entradas: EntradaDoSino[];
  /** Quantas linhas a pessoa ainda não viu (a bolinha). */
  naoVistas: number;
}

const lista = (r: { data: unknown; error: unknown }): Record<string, unknown>[] =>
  !r.error && Array.isArray(r.data) ? (r.data as Record<string, unknown>[]).filter((x) => x && typeof x === "object") : [];

async function json(caminho: string): Promise<unknown> {
  try {
    const r = await fetch(caminho, { credentials: "same-origin", cache: "no-cache" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/** Os avisos de comentário da pessoa, já com o nome de quem comentou, o título da página e o resumo (só os de comentário que existe). */
async function carregarAvisos(sb: SupabaseClient, idioma: "pt" | "en"): Promise<AvisoResolvido[]> {
  const avisos = lista(await sb.from("notifications").select("kind, comment_id, page_id, created_at").order("created_at", { ascending: false }).limit(20));
  const validos = avisos.filter(
    (a) => (a["kind"] === "reply" || a["kind"] === "comment") && Number.isSafeInteger(a["comment_id"]) && idDeConversaValido(a["page_id"]) && typeof a["created_at"] === "string",
  );
  if (!validos.length) return [];
  const ids = validos.map((a) => a["comment_id"] as number);
  const comentarios = lista(await sb.from("comments").select("id, body, user_id, deleted_at").in("id", ids));
  const porId = new Map(comentarios.filter((c) => !c["deleted_at"] && typeof c["body"] === "string").map((c) => [c["id"], c]));
  const autores = [...new Set([...porId.values()].map((c) => c["user_id"]).filter((u): u is string => typeof u === "string"))];
  const nomes = new Map(
    autores.length ? lista(await sb.from("profiles").select("id, display_name").in("id", autores)).map((p) => [p["id"], typeof p["display_name"] === "string" ? p["display_name"] : ""]) : [],
  );
  const paginas = lerPaginas(await json(`/${idioma}/paginas.json`));
  const saida: AvisoResolvido[] = [];
  for (const a of validos) {
    const c = porId.get(a["comment_id"]);
    if (!c) continue; // comentário apagado: o aviso some
    const pagina = a["page_id"] as string;
    const t = textoDoAviso(a["kind"] as "reply" | "comment", idioma, nomes.get(c["user_id"]) ?? "", paginas.get(pagina)?.titulo ?? "", resumoDoComentario(c["body"] as string, idioma));
    saida.push({ comentario: a["comment_id"] as number, tipo: a["kind"] as "reply" | "comment", titulo: t.titulo, texto: t.corpo, url: enderecoDoAviso(idioma, pagina, paginas), criadoEm: a["created_at"] as string });
  }
  return saida;
}

export async function carregarNovidades(sb: SupabaseClient, lang: string): Promise<Novidades> {
  const idioma = lang.toLowerCase().startsWith("pt") ? "pt" : "en";
  const { itens } = lerNovidades(await json(`/${idioma}/novidades.json`));
  const [visto, anotadas, avisos] = await Promise.all([
    sb.rpc("my_notifications_seen"),
    itens.length ? sb.from("site_updates").select("item_id, first_seen_at").in("item_id", itens.map((i) => i.id)) : Promise.resolve({ data: [], error: null }),
    carregarAvisos(sb, idioma).catch(() => [] as AvisoResolvido[]), // sem a migração de 01/12: sem avisos
  ]);
  const mapa = new Map<string, string>();
  for (const a of lista(anotadas)) {
    if (typeof a["item_id"] === "string" && typeof a["first_seen_at"] === "string") mapa.set(a["item_id"], a["first_seen_at"]);
  }
  const vistoEm = !visto.error && typeof visto.data === "string" ? visto.data : null;
  const entradas = entradasDoSino(itens, mapa, avisos, vistoEm);
  return { entradas, naoVistas: entradas.filter((e) => e.nova).length };
}

/**
 * Acabou de comentar (comentário novo ou resposta): os avisos o banco já escreveu (o sino já mostra); aqui só se pede à função do
 * Supabase para mandar as notificações do navegador que estiverem pendentes (de qualquer pessoa). Não manda dado nenhum. Nunca atrapalha.
 */
export function avisarDoComentario(sb: SupabaseClient): void {
  try {
    if (!sb.functions) return;
    void sb.functions.invoke("avisar-comentario", { body: {} }).catch(() => undefined);
  } catch {
    /* sem a função: o comentário já foi salvo, a notificação só não sai */
  }
}

export async function marcarVistas(sb: SupabaseClient): Promise<void> {
  const r = await sb.rpc("mark_notifications_seen");
  if (!r.error) document.dispatchEvent(new CustomEvent(EVENTO_VISTAS));
}

// ───────────── as notificações deste aparelho ─────────────

/**
 * "sem-suporte": o navegador não recebe notificações de sites (ou, no iPhone/iPad, só recebe com o site na Tela de Início).
 * "bloqueado": a pessoa (ou o navegador) bloqueou as notificações deste site; só se desfaz nas configurações do navegador.
 * "ligado" / "desligado": o botão.
 */
export type EstadoDoAparelho = "sem-suporte" | "iphone" | "bloqueado" | "ligado" | "desligado";

function ehIphoneForaDaTelaDeInicio(): boolean {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const naTelaDeInicio = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !naTelaDeInicio;
}

function temSuporte(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext;
}

async function inscricaoAtual(): Promise<PushSubscription | null> {
  const registro = await navigator.serviceWorker.getRegistration("/");
  return registro ? registro.pushManager.getSubscription() : null;
}

export async function estadoDoAparelho(sb: SupabaseClient): Promise<EstadoDoAparelho> {
  if (!temSuporte()) return ehIphoneForaDaTelaDeInicio() ? "iphone" : "sem-suporte";
  if (Notification.permission === "denied") return "bloqueado";
  if (Notification.permission !== "granted") return "desligado";
  try {
    const inscricao = await inscricaoAtual();
    if (!inscricao) return "desligado";
    // o navegador está inscrito; mas é desta conta? (o mesmo navegador pode ter sido de outra conta antes)
    const r = await sb.rpc("has_push_subscription", { endereco: inscricao.endpoint });
    return !r.error && r.data === true ? "ligado" : "desligado";
  } catch {
    return "desligado";
  }
}

/** Liga neste aparelho: pede a permissão do navegador, inscreve e guarda no banco. Devolve o estado final. */
// 01/12 (revisão): a marca "esta conta ligou as notificações neste navegador" ({conta, idioma, em}), para a conferência abaixo saber
// distinguir "outra conta entrou aqui" (desliga) de "o navegador trocou o endereço da inscrição" ou "acabou de ligar em outra aba" (grava
// de novo / espera).
const MARCA = "hc-notificacoes";
interface MarcaDoAparelho {
  conta: string;
  idioma: "pt" | "en";
  em: number;
}
function lerMarca(): MarcaDoAparelho | null {
  try {
    const m = JSON.parse(localStorage.getItem(MARCA) ?? "null") as Partial<MarcaDoAparelho> | null;
    return m && typeof m.conta === "string" && (m.idioma === "pt" || m.idioma === "en") && typeof m.em === "number" ? (m as MarcaDoAparelho) : null;
  } catch {
    return null;
  }
}
function gravarMarca(m: MarcaDoAparelho | null): void {
  try {
    if (m) localStorage.setItem(MARCA, JSON.stringify(m));
    else localStorage.removeItem(MARCA);
  } catch {
    /* sem localStorage: a conferência só não sabe da marca */
  }
}

/** Grava (ou regrava) a inscrição deste navegador na conta. */
async function salvarInscricao(sb: SupabaseClient, inscricao: PushSubscription, idioma: "pt" | "en"): Promise<boolean> {
  const json = inscricao.toJSON();
  const p256dh = json.keys?.["p256dh"];
  const auth = json.keys?.["auth"];
  if (!enderecoDeNotificacaoPermitido(inscricao.endpoint) || !chavesDaInscricaoValidas(p256dh, auth)) {
    await inscricao.unsubscribe().catch(() => undefined);
    return false;
  }
  const r = await sb.rpc("save_push_subscription", { endereco: inscricao.endpoint, chave_p256dh: p256dh, chave_auth: auth, idioma });
  if (r.error) throw r.error;
  return true;
}

export async function ligarNotificacoes(sb: SupabaseClient, lang: string): Promise<EstadoDoAparelho> {
  if (!temSuporte()) return ehIphoneForaDaTelaDeInicio() ? "iphone" : "sem-suporte";
  const permissao = await Notification.requestPermission();
  if (permissao === "denied") return "bloqueado";
  if (permissao !== "granted") return "desligado";
  const registro = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  let inscricao = await registro.pushManager.getSubscription();
  if (!inscricao) {
    inscricao = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesDaChave(CHAVE_PUBLICA_DAS_NOTIFICACOES) as BufferSource });
  }
  const idioma = lang.toLowerCase().startsWith("pt") ? "pt" : "en";
  const conta = (await sb.auth.getSession()).data.session?.user.id ?? "";
  if (conta) gravarMarca({ conta, idioma, em: Date.now() }); // antes de gravar: a conferência de outra aba espera
  if (!(await salvarInscricao(sb, inscricao, idioma))) return "sem-suporte";
  if (conta) gravarMarca({ conta, idioma, em: Date.now() });
  return "ligado";
}

/** Desliga neste aparelho: tira do banco e cancela a inscrição do navegador. */
export async function desligarNotificacoes(sb: SupabaseClient): Promise<EstadoDoAparelho> {
  const inscricao = temSuporte() ? await inscricaoAtual().catch(() => null) : null;
  if (inscricao) {
    const r = await sb.rpc("remove_push_subscription", { endereco: inscricao.endpoint });
    if (r.error) throw r.error;
    await inscricao.unsubscribe().catch(() => undefined);
  }
  gravarMarca(null);
  return "desligado";
}

/** Quanto tempo depois de ligar (em qualquer aba) a conferência não mexe em nada: a gravação ainda pode estar a caminho. */
const ESPERA_DEPOIS_DE_LIGAR_MS = 2 * 60 * 1000;

/**
 * 01/12 (revisão): este navegador recebe notificações, mas a inscrição não está na conta que está aqui. Dois casos:
 *   - foi ESTA conta que ligou aqui (a marca diz) e o navegador trocou o endereço da inscrição: grava o endereço novo de novo;
 *   - foi outra conta (outra pessoa entrou no mesmo navegador, ou a conta antiga saiu sem passar pelo "Sair"): cancela a inscrição
 *     NESTE aparelho, para os avisos pessoais de uma conta (e, se for a do administrador, os de todo comentário) não aparecerem para
 *     outra pessoa. O serviço do navegador passa a responder "não existe mais" e a função apaga a inscrição velha do banco.
 * Logo depois de ligar (em qualquer aba) não mexe em nada. Uma conferência por conta e por aba.
 */
export async function conferirAparelho(sb: SupabaseClient, eu: string): Promise<void> {
  try {
    if (!temSuporte() || Notification.permission !== "granted") return;
    const chave = "hc-aparelho-conferido";
    try {
      if (sessionStorage.getItem(chave) === eu) return;
    } catch {
      /* sem sessionStorage: confere de novo a cada página */
    }
    const inscricao = await inscricaoAtual();
    if (!inscricao) return;
    const marca = lerMarca();
    if (marca && Date.now() - marca.em >= 0 && Date.now() - marca.em < ESPERA_DEPOIS_DE_LIGAR_MS) return;
    const r = await sb.rpc("has_push_subscription", { endereco: inscricao.endpoint });
    if (r.error) return;
    if (r.data !== true) {
      if (marca && marca.conta === eu) {
        if (!(await salvarInscricao(sb, inscricao, marca.idioma))) return;
      } else {
        await inscricao.unsubscribe();
        gravarMarca(null);
        return;
      }
    }
    try {
      sessionStorage.setItem(chave, eu);
    } catch {
      /* idem */
    }
  } catch {
    /* nada aqui atrapalha a página */
  }
}
