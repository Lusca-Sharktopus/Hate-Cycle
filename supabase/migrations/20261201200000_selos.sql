-- Hᴀᴛᴇ Cʏᴄʟᴇ — o selo ao lado do nome nos comentários (01/12/2026, pedido do autor).
-- Até aqui só a conta de administrador tinha selo (🜄, a Primeira Runa d'A Lua, escolhido pelo is_admin). Agora cada conta pode ter o
-- seu, escolhido pelo autor: a coluna profiles.badge guarda o NOME do selo (não o símbolo), e o site troca o nome pelo símbolo
-- (src/scripts/comentarios/regras.ts → SELOS). Hoje: 'lua' = 🜄, 'sol' = ☼ (a Primeira Runa d'O Sol, desenho próprio na fonte
-- "Hate Cycle Runas"). Conta de administrador sem selo continua com 🜄.
--
-- Ninguém escolhe o próprio selo pelo site: a tabela profiles continua sem policy de update e sem privilégio de update para o site
-- (20261103000000_endurecer_comentarios.sql); as funções que mexem no perfil (change_my_name, set_my_avatar) só tocam as colunas delas.
-- Quem dá o selo é o autor, no SQL Editor:
--   update public.profiles set badge = 'sol' where id = (select id from auth.users where email = '<e-mail da conta>');
-- (e para tirar: set badge = null). Selo novo = acrescentar o nome no check abaixo (migração nova) e em SELOS.
--
-- Pode ser rodado mais de uma vez sem estragar nada. Prova: tools/banco_local.py (casos "selo:").
alter table public.profiles add column if not exists badge text;
alter table public.profiles drop constraint if exists profiles_badge_check;
alter table public.profiles add constraint profiles_badge_check check (badge is null or badge in ('lua', 'sol'));
