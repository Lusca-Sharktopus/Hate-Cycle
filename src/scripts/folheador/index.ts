// O leitor página a página dos quadrinhos (T17d): o ponto de entrada do script no navegador.
// Quem carrega: o <script> de src/components/Folheador.astro (o Astro o empacota num arquivo /_astro/…js, só nas páginas de capítulo
// de obra com `page_runes`). Não importa nada que leia o config.json.
// Modelo F (11/12/2026): antes de ligar o leitor, vai à página do marca-página; depois, liga a aba e a gravação da página.
import { iniciarFolheadores } from "./bloco";
import { irParaAPaginaMarcada, ligarMarcaDoQuadrinho } from "./marca";

const retomou = irParaAPaginaMarcada();
iniciarFolheadores();
ligarMarcaDoQuadrinho(retomou);
