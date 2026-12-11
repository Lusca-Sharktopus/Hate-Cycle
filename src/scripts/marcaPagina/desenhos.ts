// Modelo F (11/12/2026): os desenhos (SVG) do marca-página, montados elemento por elemento (createElementNS), nunca de um texto HTML.
// Usados pelo marca-página dos textos (./index.ts), pelo dos quadrinhos (../folheador/marca.ts) e pelos avisos. Não importa nada.

const NS = "http://www.w3.org/2000/svg";

function no(tag: string, atributos: Record<string, string>): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
  return el;
}

function svg(classe: string | null, filhos: SVGElement[]): SVGSVGElement {
  const s = no("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }) as SVGSVGElement;
  if (classe) s.setAttribute("class", classe);
  s.append(...filhos);
  return s;
}

/** O cadeado que aparece na frente da logo quando o marcador está trancado. */
export function desenhoDoCadeado(): SVGSVGElement {
  return svg("mp-cadeado", [
    no("path", { d: "M7.6 10.5V7.6a4.4 4.4 0 0 1 8.8 0v2.9", fill: "none", stroke: "#1a1226", "stroke-width": "2.6" }),
    no("rect", { x: "4.6", y: "10.2", width: "14.8", height: "11", rx: "2.4", fill: "#1a1226" }),
    no("circle", { cx: "12", cy: "14.9", r: "1.7", fill: "#2ee0b0" }),
    no("path", { d: "M12 15.8v2.6", stroke: "#2ee0b0", "stroke-width": "1.6" }),
  ]);
}

/** O ícone de marca-página (a fitinha) dos avisos. */
export function desenhoDaFita(): SVGSVGElement {
  return svg(null, [no("path", { d: "M6 3h12v18l-6-4-6 4z" })]);
}

/** Um balão de conversa (comentários). */
export function desenhoDoBalao(): SVGSVGElement {
  return svg(null, [no("path", { d: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" })]);
}

/** Uma seta para a direita (›). */
export function desenhoDaSeta(classe: string): SVGSVGElement {
  return svg(classe, [no("path", { d: "M9 6l6 6-6 6" })]);
}

/** O aviso flutuante no topo da tela ("Você voltou ao seu marca-página" + um botão ou link). Some sozinho depois de 7 s. */
export function mostrarAviso(frase: string, acao: HTMLElement): HTMLElement {
  const aviso = document.createElement("div");
  aviso.className = "mp-aviso";
  aviso.setAttribute("role", "status");
  const texto = document.createElement("span");
  texto.textContent = frase;
  aviso.append(desenhoDaFita(), texto, acao);
  document.body.appendChild(aviso);
  const sumir = () => {
    aviso.classList.add("mp-aviso-saindo");
    window.setTimeout(() => aviso.remove(), 300);
  };
  acao.addEventListener("click", sumir);
  window.setTimeout(sumir, 7000);
  return aviso;
}
