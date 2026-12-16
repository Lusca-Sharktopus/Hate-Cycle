// Regras puras da página-porta da ficha (16/12/2026): sem imports e sem DOM, testadas em tests/ficha.test.ts.

/** Junta a ficha num documento só: dados.js embutido e os ícones dos Produtos (nome sem acento → endereço blob:) em window.__PRODUTOS. */
export function montarDocumento(html: string, dados: string, icones: Record<string, string>): string {
  const seguro = (js: string): string => js.replace(/<\/script/gi, "<\\/script");
  const mapa = `<script>window.__PRODUTOS=${seguro(JSON.stringify(icones))};</script>`;
  return html.replace('<script src="dados.js"></script>', () => `${mapa}\n<script>${seguro(dados)}</script>`);
}
