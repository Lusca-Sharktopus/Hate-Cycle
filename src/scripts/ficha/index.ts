// A página-porta da ficha de personagem (16/12/2026; src/pages/ficha/index.astro).
//
// 1. Usa a sessão da conta (o mesmo login do botão da conta do cabeçalho; conexão única de ../supabase/cliente.ts).
// 2. Só segue se a conta for admin (rpc sou_admin). Isso é só para mostrar o aviso certo: quem protege de verdade é a regra do
//    balde privado `ficha-privada`, que recusa o download para qualquer conta que não seja admin.
// 3. Baixa ficha.html, dados.js e os ícones de produtos/ do balde, junta tudo num documento só e abre num <iframe> por cima da
//    página. O documento vem de um endereço blob: criado por esta página, então tem a mesma origem do site: a ficha guarda o
//    personagem no localStorage de hatecycle.com, como guardava no arquivo local.
// ⚠ Vai para o navegador: não importa nada de src/lib/.
import { clienteDoSupabase, EVENTO_DE_ENTRADA } from "../supabase/cliente";
import { montarDocumento } from "./regras";

const BALDE = "ficha-privada";
const TEXTOS = {
  conferindo: "Conferindo a sua conta…",
  semChaves: "A conexão com as contas do site não está configurada.",
  entrar: "Entre com a sua conta pelo botão da conta, no alto da página.",
  naoAutor: "Esta página é só do autor.",
  baixando: "Abrindo a ficha…",
  semFicha: "A ficha ainda não está no cofre do Supabase (balde ficha-privada).",
  erro: "Não deu para abrir a ficha. Tente recarregar a página.",
};

const aviso = document.querySelector<HTMLElement>("[data-ficha-aviso]");
const quadro = document.querySelector<HTMLIFrameElement>("[data-ficha-quadro]");
const avisar = (texto: string): void => { if (aviso) aviso.textContent = texto; };

function lerConexao(): { url: string; key: string } | null {
  const hc = (window as unknown as { HC_CONTA?: unknown }).HC_CONTA;
  if (hc === null || typeof hc !== "object") return null;
  const { url, key } = hc as Record<string, unknown>;
  return typeof url === "string" && url !== "" && typeof key === "string" && key !== "" ? { url, key } : null;
}

let abrindo = false;
async function abrir(): Promise<void> {
  if (abrindo || !quadro || !quadro.hidden) return;
  const conexao = lerConexao();
  if (!conexao) return avisar(TEXTOS.semChaves);
  abrindo = true;
  try {
    avisar(TEXTOS.conferindo);
    const sb = clienteDoSupabase(conexao.url, conexao.key);
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return avisar(TEXTOS.entrar);
    const { data: admin } = await sb.rpc("sou_admin");
    if (admin !== true) return avisar(TEXTOS.naoAutor);

    avisar(TEXTOS.baixando);
    const balde = sb.storage.from(BALDE);
    const [fichaRes, dadosRes, listaRes] = await Promise.all([balde.download("ficha.html"), balde.download("dados.js"), balde.list("produtos", { limit: 1000 })]);
    if (fichaRes.error || dadosRes.error) return avisar(TEXTOS.semFicha);

    const icones: Record<string, string> = {};
    await Promise.all((listaRes.data ?? []).filter((f) => /\.(png|webp|avif)$/i.test(f.name)).map(async (f) => {
      const { data } = await balde.download(`produtos/${f.name}`);
      if (data) icones[f.name.replace(/\.(png|webp|avif)$/i, "")] = URL.createObjectURL(data);
    }));

    const doc = montarDocumento(await fichaRes.data.text(), await dadosRes.data.text(), icones);
    // O <iframe> nasce dentro do <main>, que é uma camada própria (position: relative; z-index: 1, global.css): ali o z-index dele
    // só vale dentro do <main>, e o cabeçalho (z-index 5) ficava por cima da ficha. Solto direto no <body>, ele cobre a página
    // inteira (cabeçalho, faixa do topo, rodapé). Antes do src, para não carregar a ficha duas vezes.
    if (quadro.parentElement !== document.body) document.body.append(quadro);
    quadro.src = URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    quadro.hidden = false;
    quadro.focus();
  } catch {
    avisar(TEXTOS.erro);
  } finally {
    abrindo = false;
  }
}

// quem entra pelo botão da conta sem recarregar a página: tenta de novo
document.addEventListener(EVENTO_DE_ENTRADA, () => { void abrir(); });
void abrir();
