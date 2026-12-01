-- Hᴀᴛᴇ Cʏᴄʟᴇ — avisos de comentário (pedido do autor, 01/12/2026). Junto com as novidades do sino (20261128000000_notificacoes.sql):
--   - quem tem um comentário respondido recebe um aviso ("Fulano respondeu seu comentário em <página>");
--   - o administrador (profiles.is_admin) recebe um aviso de TODO comentário novo no site, menos os dele.
-- O aviso aparece no sino da janela da conta (com a bolinha) e, com as notificações ligadas, vira notificação do navegador.
--
-- Quem escreve os avisos é só a função do Supabase avisar-comentario (supabase/functions/), chamada pelo navegador de quem acabou de
-- comentar: ela confere, com a chave de serviço, que o comentário existe, é de quem chamou, é de agora há pouco e ainda não foi avisado
-- (public.comment_notified), e só então escreve e manda. Nenhum aviso entra por outro caminho.
--
-- Pode ser rodado mais de uma vez sem estragar nada (idempotente). Depende de 20261128000000_notificacoes.sql.
-- Como aplicar: docs/comentarios-supabase.md, seção da migração de 01/12. Prova: tools/banco_local.py (casos "avisos:").

-- ───── os avisos de cada pessoa ─────
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('reply', 'comment')),
  comment_id bigint not null references public.comments(id) on delete cascade,
  page_id text not null check (char_length(page_id) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (user_id, comment_id)
);
create index if not exists notifications_user_created on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "avisos: cada um lê os seus" on public.notifications;
create policy "avisos: cada um lê os seus" on public.notifications for select to authenticated using (auth.uid() = user_id);
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;

-- ───── os comentários que já foram avisados (só a função mexe) ─────
create table if not exists public.comment_notified (
  comment_id bigint primary key references public.comments(id) on delete cascade,
  notified_at timestamptz not null default now()
);
alter table public.comment_notified enable row level security;
revoke all on public.comment_notified from anon, authenticated;
