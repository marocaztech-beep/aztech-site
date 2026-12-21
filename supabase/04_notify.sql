-- ⚠️ PAS ENCORE APPLIQUÉ sur la base : en attente du choix du canal (Telegram ou WhatsApp payant).
-- Notification WhatsApp à chaque nouvelle commande (fonction Edge "notify-order")
create extension if not exists pg_net with schema extensions;

alter table public.shop_orders add column if not exists notified_at timestamptz;
-- les commandes déjà existantes ne doivent jamais être notifiées
update public.shop_orders set notified_at = now() where notified_at is null;

create or replace function public.shop_notify_new_order()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://fmsrvrtovflwbfvkgnqg.supabase.co/functions/v1/notify-order',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('order_id', new.id),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  return new; -- une panne de notification ne doit jamais bloquer une commande
end;
$$;
revoke all on function public.shop_notify_new_order() from public, anon, authenticated;

drop trigger if exists shop_orders_notify on public.shop_orders;
create trigger shop_orders_notify
  after insert on public.shop_orders
  for each row execute function public.shop_notify_new_order();
