-- Hᴀᴛᴇ Cʏᴄʟᴇ — avisos de comentário (pedido do autor, 01/12/2026). Junto com as novidades do sino (20261128000000_notificacoes.sql):
--   - quem tem um comentário respondido recebe um aviso ("Fulano respondeu seu comentário em <página>");
--   - o administrador (profiles.is_admin) recebe um aviso de TODO comentário novo no site, menos os dele.
-- O aviso aparece no sino da janela da conta (com a bolinha) e, com as notificações ligadas, vira notificação do navegador.
--
-- Quem escreve os avisos é o PRÓPRIO BANCO, no mesmo instante em que o comentário é salvo (gatilho notify_new_comment, abaixo): não
-- depende de ninguém chamar nada (revisão de 01/12: quem comenta direto pela API, sem passar pelo site, também gera o aviso). A
-- notificação do navegador sai depois, pela função do Supabase avisar-comentario (supabase/functions/), que o site chama logo depois
-- de salvar um comentário e que manda TODOS os avisos pendentes (de qualquer pessoa), cada um uma vez só
-- (claim_comment_notifications, só para a chave de serviço).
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
  -- quando a função avisar-comentario pegou o aviso para mandar ao navegador (nulo = ainda não)
  pushed_at timestamptz,
  unique (user_id, comment_id)
);
create index if not exists notifications_user_created on public.notifications (user_id, created_at desc);
create index if not exists notifications_comment on public.notifications (comment_id);
create index if not exists notifications_pendentes on public.notifications (id) where pushed_at is null;
create index if not exists notifications_criados on public.notifications (created_at);
alter table public.notifications enable row level security;
drop policy if exists "avisos: cada um lê os seus" on public.notifications;
create policy "avisos: cada um lê os seus" on public.notifications for select to authenticated using (auth.uid() = user_id);
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
revoke all on sequence public.notifications_id_seq from anon, authenticated;

-- ───── o gatilho: comentário novo = avisos (no mesmo instante, no banco) ─────
create or replace function public.notify_new_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid;
begin
  if new.user_id is null then
    return null;
  end if;
  begin
    -- resposta: o dono do comentário respondido (se ele ainda existe e não é a própria pessoa)
    if new.parent_id is not null then
      select c.user_id into dono from public.comments c where c.id = new.parent_id and c.deleted_at is null;
      if dono is not null and dono <> new.user_id then
        insert into public.notifications (user_id, kind, comment_id, page_id)
        values (dono, 'reply', new.id, new.page_id)
        on conflict (user_id, comment_id) do nothing;
      end if;
    end if;
    -- todo administrador, menos a própria pessoa (o admin que é dono do comentário respondido já ficou com o "respondeu")
    insert into public.notifications (user_id, kind, comment_id, page_id)
    select p.id, 'comment', new.id, new.page_id from public.profiles p where p.is_admin and p.id <> new.user_id
    on conflict (user_id, comment_id) do nothing;
  exception when others then
    -- um aviso que falhou nunca impede o comentário de ser salvo
    raise warning 'notify_new_comment: %', sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function public.notify_new_comment() from public, anon, authenticated;
drop trigger if exists notify_new_comment on public.comments;
create trigger notify_new_comment after insert on public.comments for each row execute function public.notify_new_comment();

-- ───── a função avisar-comentario pega os avisos pendentes (cada um uma vez só) ─────
-- Devolve o que ela precisa para montar a notificação: quem recebe, o tipo, a página, o texto do comentário e o nome de quem comentou
-- (comentário já apagado = não volta, e o aviso fica como pego). can_push = falso a partir da 11ª notificação, na mesma hora, de
-- quem recebe vinda da MESMA pessoa que comentou (o sino mostra todos; uma pessoa só não consegue encher o aparelho de ninguém nem
-- calar os avisos dos outros). Aviso com mais de um dia que nunca foi pego (por exemplo, enquanto faltava a chave das notificações)
-- é dado como pego sem ir para o navegador. Também apaga os avisos com mais de 180 dias.
create or replace function public.claim_comment_notifications(limite integer default 50)
returns table (user_id uuid, kind text, comment_id bigint, page_id text, body text, author_name text, can_push boolean)
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications n where n.created_at < now() - interval '180 days';  -- (índice notifications_criados: barato)
  update public.notifications n set pushed_at = now() where n.pushed_at is null and n.created_at <= now() - interval '1 day';
  return query
  with alvo as (
    select n.id from public.notifications n
    where n.pushed_at is null and n.created_at > now() - interval '1 day'
    order by n.id
    limit greatest(1, least(coalesce(limite, 50), 200))
    for update skip locked
  ),
  marcados as (
    update public.notifications n set pushed_at = now()
    from alvo
    where n.id = alvo.id
    returning n.id, n.user_id, n.kind, n.comment_id, n.page_id
  ),
  com_autor as (
    select m.*, c.body, c.user_id as autor
    from marcados m
    join public.comments c on c.id = m.comment_id and c.deleted_at is null
  ),
  na_hora as (
    select x.user_id, c2.user_id as autor, count(*) as quantos
    from public.notifications x
    join public.comments c2 on c2.id = x.comment_id
    where x.pushed_at > now() - interval '1 hour' and x.created_at > now() - interval '1 day'  -- (os velhos dados como pegos acima não contam)
      and x.user_id in (select a.user_id from com_autor a)
    group by x.user_id, c2.user_id
  )
  select a.user_id, a.kind, a.comment_id, a.page_id, a.body, p.display_name,
         coalesce(h.quantos, 0) + row_number() over (partition by a.user_id, a.autor order by a.id) <= 10
  from com_autor a
  left join public.profiles p on p.id = a.autor
  left join na_hora h on h.user_id = a.user_id and h.autor is not distinct from a.autor
  order by a.id;
end;
$$;
-- só a chave de serviço da função chama (ela continua podendo pelo privilégio padrão do Supabase); o site, não
revoke all on function public.claim_comment_notifications(integer) from public, anon, authenticated;
