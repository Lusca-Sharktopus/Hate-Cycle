// O botão da conta no cabeçalho (10/11/2026, pedido do autor; só no site novo): logo depois do seletor de idioma, em TODAS as páginas.
// Quem entrou vê a própria foto (ou a runa dela) e o clique abre a janela da conta; quem não entrou vê a silhueta e o clique abre a
// janela de login. Assim dá para chegar ao perfil mesmo numa página sem comentários.
//
// Este arquivo é pequeno de propósito: ele vai para toda página e NÃO traz o supabase-js. O resto (./painel.ts, com a conexão, a
// janela da conta e a de login) só é baixado quando precisa: a pessoa tem uma sessão guardada neste navegador, está voltando de um
// login (Google, Twitter, Discord, e-mail), acabou de entrar por outra parte da página ou clicou no botão.
//
// O sino (22/12/2026, pedido do autor), entre o botão do tema e o da conta: as novidades e notificações. Nasce escondido e só aparece
// para quem entrou (com sessão guardada, já aqui, para o cabeçalho não pular quando o painel chega; ./painel.ts confirma ou esconde).
//
// A configuração vem do window.HC_CONTA da página (src/lib/comentarios.ts → configuracaoDaConta, o único que lê as chaves).
// ⚠ Vai para o navegador: não importa nada de src/lib/.
import { textosComPadrao } from "../comentarios/regras";

declare global {
  interface Window {
    HC_CONTA?: unknown;
  }
}

/** O window.HC_CONTA lido como o window.HC da caixa (lerConfiguracao de ../comentarios/caixa.ts, sem trazer a caixa inteira). */
function lerConfiguracao(hc: unknown): { url: string; key: string; lang: string; ui: ReturnType<typeof textosComPadrao>; klipy: null } | null {
  if (hc === null || typeof hc !== "object") return null;
  const { url, key, lang, ui } = hc as Record<string, unknown>;
  if (typeof url !== "string" || url === "" || typeof key !== "string" || key === "") return null;
  return { url, key, lang: typeof lang === "string" ? lang : "en", ui: textosComPadrao(ui), klipy: null }; // a janela da conta não usa o seletor de GIFs
}

const cfg = lerConfiguracao(window.HC_CONTA);
const botao = document.querySelector<HTMLButtonElement>("button.hc-conta");
const sino = document.querySelector<HTMLButtonElement>("button.hc-sino");

/** A chave em que o supabase-js guarda a sessão neste navegador ("sb-<projeto>-auth-token"). */
export function chaveDaSessao(url: string): string {
  try {
    return `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
  } catch {
    return "";
  }
}

/**
 * 01/12 (revisão): ninguém logado neste navegador, mas as notificações continuam ligadas nele (a conta saiu sem o "Sair", a sessão
 * acabou): cancela a inscrição neste aparelho, para os avisos pessoais da conta antiga não aparecerem para quem usa o navegador depois.
 */
async function cancelarInscricaoSemConta(): Promise<void> {
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    const registro = await navigator.serviceWorker.getRegistration("/");
    const inscricao = registro ? await registro.pushManager.getSubscription() : null;
    if (inscricao) await inscricao.unsubscribe();
    localStorage.removeItem("hc-notificacoes"); // a marca "esta conta ligou aqui" (../conta/novidades.ts)
  } catch {
    /* nada aqui atrapalha a página */
  }
}

if (cfg && botao) {
  botao.hidden = false;
  let temSessao = false;
  let leuASessao = false;
  try {
    temSessao = Boolean(localStorage.getItem(chaveDaSessao(cfg.url)));
    leuASessao = true;
  } catch {
    /* sem localStorage: decide no clique */
  }
  const voltandoDoLogin = /access_token=|error_description=|[?&]code=/.test(location.hash + location.search);
  if (leuASessao && !temSessao && !voltandoDoLogin) void cancelarInscricaoSemConta();
  if (sino && temSessao) sino.hidden = false;
  let painel: Promise<{ clicar(): void; novidades(): void }> | null = null;
  const carregar = () => (painel ??= import("./painel").then((m) => m.ligarPainel(botao, cfg, sino)));
  if (temSessao || voltandoDoLogin) void carregar();
  // alguém entrou nesta página sem recarregar (login por e-mail e senha na caixa de comentários ou nos favoritos): a conexão avisa
  // (src/scripts/supabase/cliente.ts → EVENTO_DE_ENTRADA) e o botão ganha a foto; conta recém-criada = o perfil abre (./painel.ts)
  document.addEventListener("hc-conta-entrou", () => void carregar());
  botao.addEventListener("click", () => void carregar().then((p) => p.clicar()));
  sino?.addEventListener("click", () => void carregar().then((p) => p.novidades()));
}
