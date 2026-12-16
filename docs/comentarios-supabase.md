# Comentários com contas (sem Disqus)

O site continua sendo só arquivos; contas e comentários ficam num serviço gratuito chamado **Supabase**.
Cada capítulo e cada notícia ganha comentários, e **a conversa é a mesma nos dois idiomas** (inglês e português).

Enquanto o `config.json` estiver em branco, nenhuma caixa de comentários aparece no site publicado (só um aviso na prévia local, `python build.py serve`).

Sumário:
1. [Configuração inicial (uma vez, ~10 minutos)](#1-configuração-inicial-uma-vez-10-minutos)
2. [Login com o Google](#2-login-com-o-google)
3. [Editar comentários](#3-editar-comentários)
4. [Como os comentários funcionam para quem visita](#4-como-os-comentários-funcionam-para-quem-visita)
5. [Migrações do banco (Supabase CLI) — daqui para frente](#5-migrações-do-banco-supabase-cli--daqui-para-frente)
6. [O que mudou no site novo (Astro, T15)](#6-o-que-mudou-no-site-novo-astro-t15)

## 1. Configuração inicial (uma vez, ~10 minutos)

1. Crie uma conta no site do Supabase ([supabase.com](https://supabase.com)) e um **New project** (guarde a senha do banco; não vai precisar dela no site).
2. No menu do projeto: **SQL Editor → New query**. Abra o arquivo `supabase-setup.sql`, copie tudo, cole ali e clique **Run**.
3. **Project Settings → API**: copie a **Project URL** e a chave **anon public**.
4. Cole as duas em `config.json`, no bloco `"comments"`:
   ```
   "comments": { "supabase_url": "<sua Project URL>", "supabase_anon_key": "<sua chave anon public>" }
   ```
   (a chave *anon* é feita para ficar pública; **nunca** use a `service_role`).
5. **Authentication → URL Configuration**: em *Site URL* ponha o endereço do seu site (para os links de confirmação de e-mail funcionarem).
   Em *Redirect URLs* adicione o mesmo endereço com `/**` no final. Para testar no seu computador, adicione também `http://localhost:8000/**`.
6. Rode `python build.py` de novo. Crie a sua conta em qualquer capítulo, confirme o e-mail e rode o último bloco do `supabase-setup.sql`
   (o que começa com `update public.profiles ...`, bloco "4)"; troque o e-mail pelo seu e tire os `--` do começo das 3 linhas) para se tornar administrador — assim você apaga qualquer comentário.

Pronto: cada capítulo e cada notícia ganha comentários. A conversa é a mesma nos dois idiomas.

> As chaves do Supabase só existem no **seu** `config.json`. Por isso as atualizações do site nunca trazem esse arquivo: ele é seu.

## 2. Login com o Google

O botão "Continuar com o Google" só funciona depois que você ativa o Google no Supabase:

1. Em <https://console.cloud.google.com> crie um projeto → **APIs e serviços → Tela de consentimento OAuth** (tipo *Externo*, preencha nome do app e e-mail).
2. **Credenciais → Criar credenciais → ID do cliente OAuth** → tipo *Aplicativo da Web*.
   - Em **URIs de redirecionamento autorizados** cole o endereço da sua **Project URL** seguido de `/auth/v1/callback` (ex.: `<sua Project URL>/auth/v1/callback`).
   - Em **Origens JavaScript autorizadas** ponha o endereço do seu site.
3. Copie o **ID do cliente** e a **chave secreta** que o Google mostrar.
4. No Supabase: **Authentication → Providers → Google** → ative e cole os dois valores → Save.
5. Confira em **Authentication → URL Configuration** se o *Site URL* e os *Redirect URLs* (com `/**`) são os do seu site.
6. **Se você já tinha rodado o `supabase-setup.sql` antes**, rode no SQL Editor só este trecho, para que contas do Google usem o nome da conta Google (e não `user-abc123`):

```sql
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  n := trim(coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''));
  if char_length(n) > 30 then n := left(n, 30); end if;
  if char_length(n) < 2 then n := 'user-' || substr(new.id::text, 1, 6); end if;
  insert into public.profiles (id, display_name) values (new.id, n);
  return new;
end $$;
```

> **Situação (05/11/2026):** funciona no site novo. O erro que impedia era **"Unable to exchange external code"** (o Supabase não conseguia trocar o código do Google pelo login): resolvido pelo autor colando de novo o **Client ID** e uma **Client Secret** nova do Google em Authentication → Sign In / Providers → Google. Se voltar a acontecer (ou com o Discord/X), é a mesma conferência: a chave secreta e o endereço de retorno (Callback URL) no portal do provedor. Desde 05/11 a caixa de comentários mostra a mensagem que o Supabase devolver ("O login não deu certo. O servidor respondeu: …").

## 2b. Login com o Discord e com o Twitter (X) — site novo, 05/11/2026

A janela de login nova (design do autor) tem três botões: Google, Twitter e Discord. Os dois novos só funcionam depois de ativados no
Supabase; até lá, quem clicar vê a mensagem de erro do Supabase ("provider is not enabled") na própria janela.

**Discord**
1. Em <https://discord.com/developers/applications> → **New Application** (nome: Hᴀᴛᴇ Cʏᴄʟᴇ) → menu **OAuth2**.
2. Em **Redirects** → **Add Redirect** → cole `<sua Project URL>/auth/v1/callback` → **Save Changes**.
3. Copie o **Client ID** e clique em **Reset Secret** para ver o **Client Secret**.
4. No Supabase: **Authentication → Sign In / Providers → Discord** → ative, cole os dois valores → **Save**.

**Twitter (X)** — o site usa o provedor **"X / Twitter (OAuth 2.0)"** do Supabase (não o "Twitter" antigo, OAuth 1.0a)
1. Em <https://developer.x.com/en/portal/dashboard> crie um projeto e um app (o plano gratuito basta para login).
2. No app → **User authentication settings → Set up**: permissões *Read*; tipo **Web App**; **Callback URI** =
   `<sua Project URL>/auth/v1/callback`; **Website URL** = `https://hatecycle.com`; ligue o pedido de e-mail se aparecer a opção
   (exige os links da Política de Privacidade e dos Termos: use `https://hatecycle.com/pt/privacy/` para os dois, se não tiver termos).
3. Em **Keys and tokens → OAuth 2.0 Client ID and Client Secret**, copie os dois.
4. No Supabase: **Authentication → Sign In / Providers → X / Twitter (OAuth 2.0)** → ative, cole os dois valores → **Save**.

> **Situação:** o autor ativou os dois no Supabase em 05/11/2026 (app do Discord e app do X em *Production*).

O nome de quem entra pelo Discord ou pelo X vem da própria conta (a mesma regra do Google: 2 a 30 caracteres; se não servir, vira
`user-xxxxxx` e a pessoa troca na janela da conta).

## 3. Editar comentários

Quem comentou vê um botão "Editar" nos próprios comentários; depois de editado aparece "(editado)" em cinza ao lado do nome.

**Se você já tinha rodado o `supabase-setup.sql` antes**, rode no SQL Editor só o bloco `-- 5) EDITAR COMENTÁRIOS` que está no final do arquivo
(ele usa `if not exists` / `or replace`, então não dá erro de "já existe"). Até rodar, os comentários continuam aparecendo normalmente, mas o botão Editar dará erro.

## 4. Como os comentários funcionam para quem visita

- No campo de comentário (e nas respostas e edições): **Enter envia**, **Shift+Enter** pula linha.
- Respostas têm um nível só (responde-se a um comentário, não a uma resposta).
- Anti-spam: cada pessoa pode enviar 1 comentário a cada 10 segundos.
- Cada um apaga os próprios comentários; o administrador (você) apaga qualquer um.
- As notícias têm o mesmo espaço de comentários dos capítulos. Na prévia local, sem as chaves, aparece um aviso no lugar.
- Para tirar os comentários de uma página específica: `comments: false` no topo do arquivo.

Ideia guardada para depois: fotos de perfil nos comentários (item B4 de `docs/BACKLOG.md`).

## 5. Migrações do banco (Supabase CLI) — daqui para frente

Até a T15 o banco existia só como o `supabase-setup.sql`, colado à mão no SQL Editor. Agora ele também está registrado como **migrações**: arquivos SQL numerados em `supabase/migrations/`, que o **Supabase CLI** (o programa de linha de comando do Supabase) sabe quais já rodaram no seu projeto e quais ainda faltam. Assim cada mudança no banco fica guardada no git, com data, e nunca é rodada duas vezes.

- `supabase/migrations/20261016000000_inicial.sql` é **o banco que já está no ar**: um cabeçalho de comentários + o `supabase-setup.sql` inteiro, byte a byte (o teste `tests/supabase.test.ts` confere). Ele foi validado num Postgres local, com o próprio CLI: o banco que ele cria é idêntico ao do `supabase-setup.sql`.
- **Nada muda no seu banco.** Você não precisa fazer nada agora; o site novo continua usando o mesmo projeto, as mesmas tabelas e as mesmas contas.
- Não existe `supabase/config.toml` de propósito: o CLI não precisa dele para os comandos abaixo (conferido com o CLI 2.118.0), e o arquivo que o `supabase init` cria vem com configurações de Auth de exemplo (*Site URL* `http://127.0.0.1:3000` etc.) que, se um dia fossem enviadas com `supabase config push`, trocariam as do seu projeto. Se você quiser rodar o Supabase inteiro no seu computador (`supabase start`, que exige o Docker), rode `supabase init` só nessa hora e **não** use `config push`.

### Uma vez só: ligar o CLI ao seu projeto (opcional, quando quiser começar)

1. Instale o CLI (não vem no `pnpm install`, porque são ~150 MB): `pnpm dlx supabase@2.118.0 --version` roda sem instalar; ou instale pelo site do Supabase (Homebrew no Mac, Scoop no Windows). Nos comandos abaixo, `supabase` = `pnpm dlx supabase@2.118.0`.
2. Na pasta do projeto: `supabase login` (abre o navegador) e `supabase link --project-ref <o ID do seu projeto>` (o ID é a primeira parte da sua Project URL: as letras entre `https://` e o primeiro ponto; o CLI pede a senha do banco). O `link` guarda o ID em `supabase/.temp/`, que o git ignora.
3. `supabase migration list` — mostra `20261016000000` em **Local** e vazio em **Remote** (o seu projeto ainda não sabe que essa migração "já está lá").
4. **`supabase migration repair --status applied 20261016000000`** — marca a inicial como já aplicada, **sem rodar nada** no banco. Não pule este passo: sem ele, o `db push` tentaria criar as tabelas de novo (daria erro de "já existe" e pararia).
5. `supabase migration list` de novo — agora as duas colunas mostram `20261016000000`.

### Cada mudança nova no banco

1. `supabase migration new <nome-curto>` (ex.: `supabase migration new data-do-comentario`) cria `supabase/migrations/<data-e-hora>_<nome>.sql`, vazio.
2. Escreva o SQL ali, no mesmo estilo de sempre: **que possa rodar de novo sem erro** (`if not exists`, `create or replace`, `drop … if exists`). Mudança de segurança (RLS, policies, funções) passa por revisão independente.
3. `supabase db push --dry-run` mostra o que seria aplicado; `supabase db push` aplica.
4. Sem o CLI dá para fazer como antes: copie o arquivo novo inteiro, cole no SQL Editor e clique **Run** (depois, ao começar a usar o CLI, marque-o também com `migration repair --status applied <data-e-hora>`).

Nunca rode `supabase db reset --linked` (apaga o banco do projeto ligado) nem `supabase config push`.

O `supabase-setup.sql` fica congelado como está (é o que este guia manda colar num projeto novo, e o site Python ainda é a referência até a virada, T20). Mudanças novas vão em migrações, não nele.

### Migração de 03/11/2026: reforço do banco (B25) e "[comentário apagado]"

Arquivo: `supabase/migrations/20261103000000_endurecer_comentarios.sql`. **Já rodada no seu projeto (03/11/2026).** Num projeto novo, rode-a depois do `supabase-setup.sql`.

O que muda para quem visita: quase nada na tela. Comentário apagado que tem respostas passa a aparecer como **"[comentário apagado]"** (sem nome, sem botões), e as respostas das outras pessoas ficam; sem respostas, ele some como antes. Quando a última resposta de um comentário apagado some, ele some junto. O resto fecha brechas de quem mexe no banco direto, sem passar pelo site: data inventada, limite de 10 s burlado, comentário em página que não existe, comentário só de espaços, edições sem limite, permissões que o site nunca usou. Conta apagada: as respostas e os comentários sem resposta dela somem; os que têm respostas de outras pessoas viram "[comentário apagado]".

**Como aplicar (sem o CLI, ~2 minutos):**

1. Supabase → seu projeto → **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/migrations/20261103000000_endurecer_comentarios.sql`, copie **tudo** e cole.
3. **Run**. Deve aparecer "Success. No rows returned". Se der erro, não tente de novo: me mande um print.
4. Pode rodar de novo sem estragar nada (ex.: se não tiver certeza de que rodou).

Com o CLI: `supabase db push` (depois de marcar a inicial como aplicada, passo 4 da seção anterior).

**Como foi provado:** `python3 tools/banco_local.py` sobe um Postgres local com uma imitação do Supabase, aplica todas as migrações (a última duas vezes) e roda os casos (53 hoje, com os do marca-página: cada brecha fechada e tudo o que o site faz continuando a funcionar). A caixa de comentários dos dois sites mostra "[comentário apagado]" (`c_deleted`, texto padrão no `build.py`/`src/lib/comentarios.ts`; dá para trocar pelo `config.json → ui`).

### Migração de 03/11/2026: marca-páginas

Arquivo: `supabase/migrations/20261103020000_marca_paginas.sql`. **Já rodada no seu projeto (03/11/2026, versão com os ajustes da revisão).** Num projeto novo, rode depois da de cima (ela usa a tabela de perfis).

O que muda para quem visita: quem tem conta passa a ter o marca-página guardado na conta (vale em qualquer aparelho). Sem conta, o marca-página continua funcionando, guardado só no navegador. Enquanto a migração não for rodada, nada quebra: sem conta, o marca-página funciona normalmente no navegador; com conta, o marcador anda na página, mas não fica guardado (com conta o site nunca grava no navegador, para não deixar a posição de uma pessoa num computador compartilhado).

A tabela `bookmarks` guarda, por pessoa e por capítulo, o parágrafo e a fração dentro dele. Cada pessoa só vê e mexe nos próprios (RLS); visitante sem conta não toca na tabela; no máximo 1000 por pessoa (com uma trava contra pedidos simultâneos); a conta apagada leva os marca-páginas junto. Revisada por um revisor independente em 03/11 (nada grave; os quatro ajustes que ele pediu já estão no arquivo).

**Como aplicar (~2 minutos):** igual à de cima: SQL Editor → New query → cole **tudo** de `supabase/migrations/20261103020000_marca_paginas.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada. Se der erro, me mande um print.

**Como foi provado:** `python3 tools/banco_local.py` (os casos do marca-página: ler e gravar o próprio, não ver nem mexer no de outra pessoa, visitante sem conta barrado, dono e capítulo que não mudam, formato do capítulo, limite, conta apagada).

### Migração de 03/11/2026: a janela da conta

Arquivo: `supabase/migrations/20261103040000_conta.sql`. **Já rodada no seu projeto (03/11/2026, versão com os ajustes da revisão).** Num projeto novo, rode depois das duas de cima.

O que muda para quem visita (só no site novo): em "Conectado como **Fulano**", o nome vira um botão. O clique abre uma janela, com o resto da página escurecido, onde a pessoa troca o nome que aparece nos comentários (2 a 30 caracteres) e pode apagar a conta. Apagar pede uma segunda confirmação que explica o que some; a conta, o nome e os marca-páginas vão embora; os comentários somem, e os que têm respostas de outras pessoas ficam como "[comentário apagado]" (as mesmas regras da migração do reforço).

**Regras do nome** (revisão independente de 03/11, valem também para o nome de quem cria conta, inclusive pelo Google): de 2 a 30 caracteres; espaços a mais saem; nada de caracteres invisíveis ou que invertem a direção do texto (eles embaralhavam a data ao lado do nome); **"Lusca" e "Sharktopus" ficam reservados para a conta de admin** (a sua: depois de virar admin, você pode se chamar assim pela janela; quem tenta criar conta com esse nome fica com `user-xxxxxx`); e **uma troca de nome por hora** (o nome novo aparece em todos os comentários antigos, então sem limite dava para "assinar" com outro nome depois).

São duas funções do banco, `change_my_name` e `delete_my_account`, que só agem sobre quem as chama; visitante sem conta não pode usar nenhuma. Ninguém ganha permissão de mexer na tabela de perfis diretamente (o "admin" continua intocável). Enquanto a migração não for rodada, a janela abre, mas salvar o nome ou apagar a conta mostra "Algo deu errado".

**Depois de aplicar, vale um teste com uma conta descartável** (crie uma com outro e-mail, troque o nome, apague a conta e confira em Authentication → Users que ela sumiu).

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261103040000_conta.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada.

**Como foi provado:** `python3 tools/banco_local.py` (casos "conta:": trocar o próprio nome, nomes recusados, visitante barrado, ninguém mexe no perfil direto, apagar a conta levando perfil, marca-páginas e comentários pelas regras certas); no site, `tests/comentarios-dom.test.ts` (a janela num DOM simulado) e o Supabase falso de `tools/comentarios_playwright.py`.

### Migração de 03/11/2026: histórias favoritas

Arquivo: `supabase/migrations/20261103060000_favoritos.sql`. **Já rodada no seu projeto (03/11/2026).** Num projeto novo, rode depois das de cima.

O que muda para quem visita (só no site novo, página Histórias): uma estrela no canto de cima de cada capa (aparece com o mouse em cima da capa) e um botão de estrela no começo da linha de busca, que mostra só as favoritas. Sem conta, os dois abrem uma janela avisando que o recurso exige login. Com conta, os favoritos ficam na tabela `favorites`: cada pessoa só vê e mexe nos próprios, visitante sem conta não toca nela, no máximo 300 por pessoa, e a conta apagada leva os favoritos junto. Enquanto a migração não for rodada, quem tem conta vê a estrela, mas favoritar mostra "Não deu para salvar o favorito".

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261103060000_favoritos.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada.

**Como foi provado:** `python3 tools/banco_local.py` (casos "favoritos:"); no site, `tests/favoritos.test.ts` e `tests/favoritos-dom.test.ts`.

### Migração de 10/11/2026: fotos de perfil

Arquivo: `supabase/migrations/20261110000000_fotos_de_perfil.sql`. **Já rodada no seu projeto (10/11/2026).** Depende da migração da janela da conta (03/11).

O que muda para quem visita (só no site novo): na janela da conta (clique no próprio nome em "Conectado como"), o círculo da foto abre "escolher uma imagem" (clicar ou arrastar o arquivo), depois a tela de recorte (arrastar a imagem, aproximar pela barra) e "Salvar foto". A foto aparece na janela e ao lado do nome em todo comentário. Quem não tem foto ganha uma runa sorteada, sempre a mesma para a mesma conta (isso não usa o banco).

Como fica guardado: o arquivo vai para o **Storage** do Supabase, num "balde" público chamado `avatars` que a própria migração cria, na pasta da pessoa (`<id da conta>/<nome aleatório>.webp`, 256 × 256, poucos KB; o Safari manda `.jpg`). O perfil (`profiles.avatar_path`) aponta para o arquivo. Cada pessoa só põe e tira arquivos da própria pasta, no máximo 3 de cada vez, só WebP/JPEG de até 200 KB; trocar a foto apaga a velha; apagar a conta apaga as fotos antes. Enquanto a migração não for rodada, os comentários continuam funcionando normalmente e todo mundo aparece com a runa; tentar salvar uma foto mostra "As fotos de perfil ainda não estão ligadas no banco do site".

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261110000000_fotos_de_perfil.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada. Para conferir: menu **Storage** → deve aparecer o balde `avatars` marcado como "Public".

**Como foi provado:** `python3 tools/banco_local.py` (casos "foto:", com uma imitação do Storage); no site, `tests/comentarios.test.ts` (regras da foto, do recorte e dos endereços) e `tests/comentarios-dom.test.ts` (a janela inteira, com HTML no nome e nos títulos).

### Migração de 10/11/2026: imagens nos comentários

Arquivo: `supabase/migrations/20261110120000_imagens_nos_comentarios.sql`. **Ainda não rodada no seu projeto.** Depende só da migração inicial.

O que muda para quem visita (só no site novo): embaixo de cada campo de comentário há uma barra com **B** (negrito), *I* (itálico), U (sublinhado), S (riscado), o olho cortado (spoiler: o texto fica tapado até a pessoa clicar), as aspas (citação), o rostinho (emojis comuns e uma aba com as runas de Hᴀᴛᴇ Cʏᴄʟᴇ), **GIF** (só depois que você puser a chave do KLIPY, veja abaixo) e a moldura (enviar imagem; também dá para colar ou arrastar a imagem no campo). Até 4 GIFs ou imagens por comentário; eles aparecem embaixo do texto e crescem com um clique. A formatação fica guardada no texto como marcas (`**negrito**`, `||spoiler||`, `> citação`…), então nada muda no banco para ela.

Como as imagens ficam guardadas: o navegador reduz a imagem para no máximo 1600 px e grava em WebP (o Safari grava JPEG; GIF animado vai como está), e ela vai para o **Storage**, num balde público `comment-images` que a migração cria, na pasta da pessoa. Cada pessoa: só WebP/JPEG/GIF de até 2 MB, no máximo 30 imagens por dia e 500 no total; só põe e tira arquivos da própria pasta. Apagar o comentário (ou tirar a imagem ao editar, ou apagar a conta) apaga o arquivo. **Você, como admin, pode apagar a imagem de qualquer pessoa**: é só apagar o comentário pelo site (ou apagar o arquivo no menu Storage → `comment-images`). Enquanto a migração não for rodada, tudo funciona menos o envio de imagens, que mostra "Não deu para enviar a imagem".

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261110120000_imagens_nos_comentarios.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada. Para conferir: menu **Storage** → deve aparecer o balde `comment-images` marcado como "Public".

**Espaço:** o plano grátis do Supabase tem 1 GB de Storage. Uma imagem reduzida costuma ter de 100 a 400 KB, então cabem alguns milhares. Dá para acompanhar em Settings → Usage.

**Como foi provado:** `python3 tools/banco_local.py` (casos "imagem:"); no site, `tests/formato-dos-comentarios.test.ts` (as marcas, os endereços aceitos, as contas do editor) e `tests/comentarios-dom.test.ts` (a caixa inteira, com HTML e endereços estranhos dentro das marcas).

### Migração de 16/12/2026: a ficha de personagem privada

Arquivo: `supabase/migrations/20261216000000_ficha_privada.sql`. **Ainda não rodada no seu projeto.** Não depende de nenhuma outra além da inicial.

O que muda: o site ganha a página **hatecycle.com/ficha/** (fora dos buscadores, fora dos menus). Ela pede o login do botão da conta e, se a conta for a sua (admin), abre a ficha automática do sistema de RPG por cima da página. Para qualquer outra pessoa aparece "Esta página é só do autor". O repositório e o site são públicos, então **a ficha não está neles**: ela mora num balde **privado** do Storage, `ficha-privada`, que só uma conta admin consegue baixar. O personagem continua salvo no navegador (como no arquivo local), agora no endereço do site.

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261216000000_ficha_privada.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada. Para conferir: menu **Storage** → deve aparecer o balde `ficha-privada` **sem** a marca "Public".

**Como subir (e atualizar) a ficha:** Storage → `ficha-privada` → **Upload files** → escolha `ficha.html` e `dados.js`; depois **Create folder** `produtos` → entre nela → Upload de todos os ícones `.png`. Os ícones vão **com nome sem acento** (`Expressao.png`, `Poscognicao.png`), porque o Storage recusa acento no nome; a ficha procura assim. Para atualizar, suba o arquivo novo por cima (o painel pergunta se substitui). O painel usa a chave de serviço do projeto, por isso consegue subir; pelo site ninguém sobe, troca nem apaga nada nesse balde.

**Como foi provado:** `tests/ficha.test.ts` (a montagem da ficha baixada e a página publicada sem nada da ficha) e a página aberta no navegador com e sem conta.

### GIFs do KLIPY (10/11/2026): a chave

O botão **GIF** só aparece depois que você puser uma chave do KLIPY no `config.json`. (O Tenor, do Google, foi desligado em 30/06/2026.) A chave é pública como a chave anon do Supabase: vai para o navegador de quem abre o seletor, e o KLIPY espera isso.

1. Entre em <https://partner.klipy.com/api-keys>, crie a conta, clique em **Add Platform** e preencha com os dados do site (nome Hᴀᴛᴇ Cʏᴄʟᴇ, endereço `https://hatecycle.com`).
2. Em **Create API Key**, crie a chave. Ela começa como chave de teste, com limite de pedidos por minuto; quando quiser, nos três pontinhos ao lado da chave, **Request Production** (grátis).
3. No `config.json`, dentro de `"comments"`, junto das duas chaves do Supabase, acrescente a linha `"klipy_api_key": "<sua chave do KLIPY>"` (lembre da vírgula na linha de cima).
4. Faça o commit e o push: o botão GIF aparece em todos os campos de comentário.

O que o visitante vê: um painel com os GIFs em destaque, uma busca ("Pesquisar no KLIPY", no idioma da página) e "Powered by KLIPY" embaixo, como o KLIPY pede. O filtro de conteúdo está no nível "medium" (mais ou menos PG). O navegador só fala com o KLIPY quando a pessoa abre o painel; quem lê um comentário com GIF carrega a imagem dos servidores do KLIPY. **Vale acrescentar isso à Política de Privacidade** (como você fez com o Disqus); o texto é seu, eu não mexi.

### Migração de 28/11/2026: novidades e notificações

Arquivo: `supabase/migrations/20261128000000_notificacoes.sql`. **Rodada no projeto do ar em 28/11/2026** (pelo SQL Editor, com o autor logado). Depende da migração de reforço (03/11).

O que muda para quem visita (só no site novo, só com conta): na janela da conta, ao lado da lixeira, um **sino**. Ele abre a tela **Novidades**: as notícias mais recentes (e os posts do Blog, quando a seção existir), com a etiqueta **Nova** nas que a pessoa ainda não viu, e o botão **Receber notificações neste aparelho**. Quando há novidade não vista, aparece uma **bolinha vermelha** no sino e no botão da conta do cabeçalho; abrir o sino conta tudo como visto e a bolinha some. Com as notificações ligadas, o navegador avisa cada notícia nova, mesmo com o site fechado (no Android, no computador; no iPhone/iPad só com o site na Tela de Início).

Três tabelas novas: `site_updates` (o que já saiu no site e a hora em que apareceu; só a função abaixo escreve), `notification_state` (quando cada pessoa abriu o sino pela última vez) e `push_subscriptions` (os aparelhos com notificação ligada). O site nunca lê os aparelhos de ninguém: só a função das notificações lê. Apagar a conta apaga tudo junto.

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261128000000_notificacoes.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada. Enquanto ela não for rodada, o sino aparece sem nada marcado como novo e o botão de notificações dá erro.

**Como foi provado:** `python3 tools/banco_local.py` (casos "novidades:" e "notificações:"); no site, `tests/novidades.test.ts`, `tests/comentarios-dom.test.ts` (a tela do sino) e `tests/conta-dom.test.ts` (a bolinha); no navegador, `python3 tools/novidades_playwright.py`.

### Migração de 01/12/2026: avisos de comentário

Arquivo: `supabase/migrations/20261201000000_avisos_de_comentarios.sql`. Depende da migração de 28/11. **Rodada no projeto do ar em 01/12/2026** (pelo SQL Editor, com o autor logado; conferido depois: o gatilho existe, a chave de serviço pode chamar `claim_comment_notifications` e o site não, e o site só lê os próprios avisos).

O que muda para quem visita (só no site novo, só com conta): o sino da janela da conta passa a mostrar também **avisos de comentário**, misturados com as novidades, do mais recente para o mais antigo:
- **"Fulano respondeu seu comentário em <página>"**, quando alguém responde a um comentário seu;
- só para você (a conta de administrador): **"Fulano comentou em <página>"**, a cada comentário novo no site inteiro (menos os seus).

Cada aviso mostra o começo do comentário e leva direto à caixa de comentários daquela página. A bolinha vermelha acende para eles como para as notícias. Com as notificações ligadas no aparelho, cada aviso também vira notificação do navegador (precisa do segredo `VAPID_PRIVATE_KEY`, o mesmo das novidades; no máximo 10 por hora vindas de uma mesma pessoa, o resto fica só no sino). Comentário apagado = o aviso some do sino.

Uma tabela nova, `notifications` (os avisos; cada pessoa só lê os seus). Quem escreve nela é o **próprio banco**, no instante em que o comentário é salvo (um gatilho): o aviso existe mesmo que a pessoa comente sem passar pelo site. Ninguém do site escreve, muda ou apaga avisos. Avisos com mais de 180 dias são apagados sozinhos. Se um dia você **importar comentários direto pelo SQL Editor**, cada um vira aviso para você: antes, rode `alter table public.comments disable trigger notify_new_comment;` e, depois, `alter table public.comments enable trigger notify_new_comment;`.

**Como aplicar (~2 minutos):** SQL Editor → New query → cole **tudo** de `supabase/migrations/20261201000000_avisos_de_comentarios.sql` → **Run** → "Success. No rows returned". Pode rodar de novo sem estragar nada. Enquanto ela não for rodada, o sino continua só com as notícias, sem erro.

**Como foi provado:** `python3 tools/banco_local.py` (casos "avisos:": o gatilho, quem lê o quê, uma vez só, o teto por hora de cada pessoa, comentário salvo mesmo se o aviso falhar); `tests/novidades.test.ts` (as regras dos avisos), `tests/comentarios-dom.test.ts` (o aviso no sino, nome e comentário só como texto; a caixa chama a função depois de salvar); `tools/novidades_playwright.py`, bloco D (no navegador); a função, num ensaio com login, banco e envio falsos (Deno). Revisão de segurança independente em 01/12 (o desenho do gatilho saiu dela).

### Migração de 01/12/2026: selos ao lado do nome

Arquivo: `supabase/migrations/20261201200000_selos.sql`. **Rodada no projeto do ar em 01/12/2026.** Cria a coluna `profiles.badge`: o selo que aparece ao lado do nome nos comentários. Hoje existem `lua` (🜄, a Primeira Runa d'A Lua, a do administrador) e `sol` (☼, a Primeira Runa d'O Sol). Ninguém escolhe o próprio selo pelo site; quem dá é você, no SQL Editor:

```sql
update public.profiles set badge = 'sol' where id = (select id from auth.users where email = '<e-mail da conta>') returning display_name, badge;
```

Para tirar: `set badge = null`. Selo novo (outra runa) = me peça: entra no código e numa migração nova.

## 7. A função das notificações (28/11/2026)

Quem manda as notificações é uma **Edge Function** do Supabase chamada `avisar-novidades` (o código está em `supabase/functions/avisar-novidades/`). Depois de cada publicação, o GitHub Actions espera o site novo entrar no ar e chama a função (passo **Avisar as novidades** do deploy, `tools/avisar_novidades.mjs`). A função lê as notícias que estão no ar (`/pt/novidades.json` e `/en/novidades.json`), anota as novas e manda uma notificação para cada aparelho ligado, no idioma em que a pessoa ligou (se a notícia só existe no outro idioma, vai a do outro). Só notícias dos últimos 7 dias viram notificação; chamar a função de novo não repete nada. Na **primeira vez** que ela roda, só anota o que já está no site, sem mandar nada.

Ela precisa de uma **chave privada** (o par da chave pública que está no código do site, `src/scripts/conta/regrasDasNovidades.ts`). Essa chave nunca vai para o GitHub: fica só nos segredos do Supabase.

**Estado (28/11/2026; republicada em 01/12):** migração rodada e função `avisar-novidades` publicada pelo editor do painel (um arquivo só: o `regras.ts` colado dentro do `index.ts`, mesma lógica). Segredo `VAPID_PRIVATE_KEY` posto em 01/12.

**Como ligar (uma vez, ~5 minutos):**
1. Rode a migração de 28/11 (acima).
2. No painel do Supabase: **Edge Functions** → **Deploy a new function** → **Via Editor**. Nome: `avisar-novidades`. Apague o exemplo, cole o conteúdo de `supabase/functions/avisar-novidades/index.ts` e acrescente um segundo arquivo `regras.ts` com o conteúdo de `supabase/functions/avisar-novidades/regras.ts`. **Deploy**. Deixe ligado o "Enforce JWT verification" (o padrão).
3. **Edge Functions** → **Secrets** → **Add new secret**: nome `VAPID_PRIVATE_KEY`, valor = a chave privada que eu te mandei no arquivo `chave-privada-das-notificacoes.txt`. **Save**. Depois disso pode apagar o arquivo.
4. Na próxima publicação do site, em GitHub → Actions → a última execução → **Avisar as novidades**, deve aparecer `notificações: {"versao":…,"primeira_vez":…}`. Daí em diante, cada notícia nova vira notificação.

Antes desses passos o site funciona normalmente: o passo "Avisar as novidades" só mostra um aviso amarelo e o deploy continua verde.

**Trocar a chave** (se ela vazar): gere um par novo, troque a pública em `regrasDasNovidades.ts` (e na cópia `supabase/functions/avisar-novidades/regras.ts`) e a privada no segredo. Todo mundo que tinha ligado as notificações precisa ligar de novo.

### 7b. A função dos avisos de comentário (01/12/2026)

`avisar-comentario` (código em `supabase/functions/avisar-comentario/`) manda as **notificações do navegador** dos avisos (os avisos do sino o banco já escreveu). O site a chama logo depois de salvar um comentário; ela pega **todos** os avisos ainda não mandados, de qualquer pessoa, e manda cada um uma vez só, para os aparelhos de quem recebe. Se alguém comentar sem passar pelo site, a notificação daquele aviso sai na próxima chamada (o próximo comentário de qualquer pessoa no site). Ela só aceita quem está logado e não lê nada do pedido. Página que não existe no site no ar não vira notificação (o aviso fica no sino). O título da página vem do `/<idioma>/paginas.json` do site no ar.

**Estado (01/12/2026):** migração rodada, função `avisar-comentario` publicada pelo editor do painel (um arquivo só, com o `regras.ts` colado dentro; o mesmo código do repositório, conferido por SHA-256) e "Verify JWT with legacy secret" **desligado**; `avisar-novidades` republicada no mesmo dia (só apaga inscrição com 404/410). Testado do site: sem login a função responde 401. O segredo `VAPID_PRIVATE_KEY` (seção 7, passo 3), que vale para as duas, foi posto pelo autor às 19h16 de 01/12 (o SHA-256 do painel confere). Tudo pronto: falta só cada pessoa ligar as notificações no sino.

**Como publicar (uma vez, ~5 minutos):**
1. Rode a migração de 01/12 (acima).
2. Edge Functions → **Deploy a new function** → **Via Editor**. Nome: `avisar-comentario`. Apague o exemplo, cole o `index.ts` e acrescente o `regras.ts` (os dois de `supabase/functions/avisar-comentario/`). **Deploy**.
3. Na função → **Details** (ou Settings): **desligue** o "Verify JWT with legacy secret" / "Enforce JWT verification". É de propósito: a função confere o login sozinha (com qualquer tipo de chave do projeto) e responde 401 a quem não está logado.
4. O segredo `VAPID_PRIVATE_KEY` é o mesmo da seção 7 (os segredos valem para todas as funções). Sem ele, os avisos aparecem no sino, só não viram notificação do navegador.

O que a função fez fica em Edge Functions → `avisar-comentario` → **Logs** (`avisar-comentario: N avisos, N notificações, N inscrições removidas`); a resposta para o navegador é sempre só `{"ok":true}`, de propósito.

Enquanto a função não existir, comentar continua funcionando normalmente: o aviso só não sai.

**Privacidade:** quem liga as notificações recebe os avisos pelo serviço do próprio navegador (Google no Chrome/Edge/Opera, Mozilla no Firefox, Apple no Safari); o site guarda só o endereço que o navegador dá e as duas chaves dele, ligados à conta. **Vale uma linha na Política de Privacidade**; o texto é seu, eu não mexi.

## 6. O que mudou no site novo (Astro, T15)

Para quem visita, **nada**: mesma caixa, mesmos botões e textos, mesmas conversas (os IDs `works/<obra>/<capítulo>` e `news/<pasta>` não mudaram), e quem já estava conectado continua conectado (a sessão fica guardada no navegador com o mesmo nome).

Por dentro:
- o site Python continua usando o `static/comments.js` e o `supabase-js` do jsDelivr (versão "2", que muda sozinha quando sai uma nova). O site Astro usa um **script próprio em TypeScript** (`src/scripts/comentarios/`), com o `@supabase/supabase-js` **instalado numa versão fixa** (`package.json`, hoje 2.117.2) e empacotado junto: nada vem de outro site, e uma versão nova só entra quando alguém a instala e testa;
- esse script só é carregado nas páginas que têm comentários (capítulos e notícias);
- única diferença visível, de propósito: no celular, o texto de exemplo da barra ("Escreva um comentário…") aparece inteiro, em vez de cortado ao meio (B23 do backlog);
- as chaves continuam vindo do seu `config.json` (bloco `"comments"`), do mesmo jeito.

O `static/comments.js` sai na virada (T20), junto com o gerador Python.
