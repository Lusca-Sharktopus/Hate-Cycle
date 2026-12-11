// Modelo F (11/12/2026, pedidos do autor): o marca-página dos quadrinhos lidos página a página. Guarda neste navegador a página em que a
// pessoa parou (a mesma chave dos textos, hc-marca-paginas: p = página − 1, g = quanto do capítulo já foi), e ao abrir o capítulo sem
// página no endereço vai direto até ela, com o aviso "Você parou na página N · Ir ao início". A aba do marca-página (a mesma dos textos)
// fica na borda da folha: um clique a TRANCA na página atual (cadeado na frente da logo) e outro a destranca (volta a seguir a leitura).
import iconeUrl from "../../assets/marca-pagina/hc-branco.png?url";
import { desenhoDoCadeado, mostrarAviso } from "../marcaPagina/desenhos";
import { CHAVE_DAS_MARCAS, CHAVE_DAS_TRANCADAS, idDoCapitulo, lerMarcas, lerTrancadas, textosDoIdioma } from "../marcaPagina/regras";

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}
function gravar(chave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    /* sem armazenamento: o marca-página dura até fechar a página */
  }
}

/** Antes de o leitor ligar: se o endereço não pede página e há marca-página, põe a página dele no endereço. Devolve a página (ou null). */
export function irParaAPaginaMarcada(): number | null {
  if (/[?&]retomar\b/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash);
  const id = idDoCapitulo(location.pathname);
  const el = document.querySelector<HTMLElement>("[data-folheador]");
  if (!id || !el || location.hash) return null;
  const total = Number(el.dataset["total"]) || 0;
  const m = lerMarcas(ler(CHAVE_DAS_MARCAS))[id];
  const n = m ? m.p + 1 : 0;
  if (n <= 1 || n > total) return null;
  history.replaceState(null, "", `#p${n}`);
  return n;
}

/** Depois de o leitor ligar: a aba, guardar a página a cada troca e o aviso de quando a página abriu no marca-página. */
export function ligarMarcaDoQuadrinho(retomou: number | null): void {
  const id = idDoCapitulo(location.pathname);
  const el = document.querySelector<HTMLElement>("[data-folheador]");
  const caixa = el?.closest<HTMLElement>(".reader-box");
  if (!id || !el || !caixa) return;
  const T = textosDoIdioma(document.documentElement.lang || "pt");
  const total = Number(el.dataset["total"]) || 1;
  const obra = id.split("/")[1] ?? "";
  let trancado = lerTrancadas(ler(CHAVE_DAS_TRANCADAS))[obra] === true;
  const paginaAtual = () => Number(el.dataset["pagina"]) || 1;

  function guardarPagina(): void {
    const n = paginaAtual();
    const marcas = lerMarcas(ler(CHAVE_DAS_MARCAS));
    marcas[id as string] = { p: n - 1, f: 0, t: Date.now(), g: Math.round((n / total) * 1000) / 1000 };
    gravar(CHAVE_DAS_MARCAS, JSON.stringify(marcas));
  }

  // a aba
  const marcador = document.createElement("button");
  marcador.type = "button";
  marcador.className = "mp-marcador fl-marcador";
  const ponta = document.createElement("span");
  ponta.className = "mp-ponta";
  ponta.setAttribute("aria-hidden", "true");
  const aba = document.createElement("span");
  aba.className = "mp-aba";
  const icone = document.createElement("img");
  icone.alt = "";
  icone.draggable = false;
  icone.src = iconeUrl;
  aba.append(icone, desenhoDoCadeado());
  marcador.append(ponta, aba);
  caixa.appendChild(marcador);
  const posicionar = () => {
    const img = el.querySelector<HTMLElement>(".comic > img:not([hidden])");
    if (!img) return;
    const ri = img.getBoundingClientRect();
    const rc = caixa.getBoundingClientRect();
    marcador.style.top = `${ri.top - rc.top + Math.min(ri.height / 2, 420)}px`;
  };
  const mostrarTrava = () => {
    marcador.classList.toggle("mp-trancado", trancado);
    marcador.setAttribute("aria-pressed", String(trancado));
    marcador.title = trancado ? T.destrancar : T.trancar;
    marcador.setAttribute("aria-label", trancado ? T.destrancar : T.trancar);
  };
  marcador.addEventListener("click", () => {
    trancado = !trancado;
    const todas = lerTrancadas(ler(CHAVE_DAS_TRANCADAS));
    if (trancado) todas[obra] = true;
    else delete todas[obra];
    gravar(CHAVE_DAS_TRANCADAS, Object.keys(todas).length ? JSON.stringify(todas) : null);
    mostrarTrava();
    guardarPagina();
  });
  mostrarTrava();
  posicionar();
  new ResizeObserver(posicionar).observe(el);
  window.addEventListener("hashchange", () => {
    posicionar();
    if (!trancado) guardarPagina();
  });
  // abrir o capítulo já conta como estar na página 1 (se não estiver trancado em outra)
  if (!trancado && !lerMarcas(ler(CHAVE_DAS_MARCAS))[id]) guardarPagina();

  if (retomou) {
    const inicio = document.createElement("button");
    inicio.type = "button";
    inicio.textContent = T.inicio;
    inicio.addEventListener("click", () => {
      location.hash = "#p1";
    });
    mostrarAviso(T.parouNaPagina(retomou), inicio);
  }
}
