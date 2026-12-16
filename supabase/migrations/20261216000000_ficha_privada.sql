-- Ficha de personagem privada (16/12/2026, pedido do autor).
--
-- A ficha automática do sistema de RPG (ficha.html, dados.js e os ícones dos Produtos) NÃO vai para o repositório nem para o site:
-- os dois são públicos. Ela mora num balde PRIVADO do Storage, `ficha-privada`, e a página-porta /ficha/ do site
-- (src/pages/ficha/index.astro + src/scripts/ficha/) só consegue baixá-la com a sessão de uma conta admin (profiles.is_admin).
--
-- Quem sobe os arquivos é o autor, pelo painel do Supabase (Storage → ficha-privada → Upload): o painel usa a chave de serviço,
-- que passa por cima destas regras. Pelo site ninguém sobe, troca nem apaga nada aqui (não há policy de insert/update/delete).
--
-- Depende de public.sou_admin() (migração 20261110120000_imagens_nos_comentarios.sql); é recriada aqui igual, para esta migração
-- funcionar sozinha. Idempotente: pode rodar de novo.

create or replace function public.sou_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;
revoke execute on function public.sou_admin() from public, anon;
grant execute on function public.sou_admin() to authenticated;

-- O balde: privado (public = false: os arquivos NÃO têm endereço público) e só com os tipos que a ficha usa
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ficha-privada', 'ficha-privada', false, 5242880,
        array['text/html', 'text/javascript', 'application/javascript', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Ver/baixar: só conta admin
drop policy if exists "ficha-privada: so o admin ve" on storage.objects;
create policy "ficha-privada: so o admin ve" on storage.objects for select to authenticated
  using (bucket_id = 'ficha-privada' and (select public.sou_admin()));
