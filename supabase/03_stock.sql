-- Stock des articles
-- stock = NULL  -> stock non suivi (toujours disponible)
-- stock = 0     -> rupture de stock (commande impossible)
-- stock = N     -> N pièces ; le stock baisse à chaque commande et remonte si la commande est annulée
alter table public.shop_products
  add column if not exists stock integer check (stock is null or stock >= 0);

create or replace function public.shop_place_order(
  p_first_name text,
  p_last_name text,
  p_phone text,
  p_address text,
  p_delivery_mode_id bigint,
  p_items jsonb
) returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_product public.shop_products;
  v_qty integer;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric(10,2) := 0;
  v_mode public.shop_delivery_modes;
  v_delivery numeric(10,2) := 0;
  v_id bigint;
  v_recent integer;
begin
  p_first_name := btrim(coalesce(p_first_name, ''));
  p_last_name  := btrim(coalesce(p_last_name, ''));
  p_phone      := btrim(coalesce(p_phone, ''));
  p_address    := btrim(coalesce(p_address, ''));

  if char_length(p_first_name) not between 1 and 80
     or char_length(p_last_name) not between 1 and 80
     or char_length(p_address) not between 3 and 500 then
    raise exception 'INVALID_CUSTOMER';
  end if;
  if p_phone !~ '^\+?[0-9 .()-]{8,24}$' then
    raise exception 'INVALID_PHONE';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'INVALID_ITEMS';
  end if;

  select count(*) into v_recent from public.shop_orders
   where phone = p_phone and created_at > now() - interval '10 minutes';
  if v_recent >= 5 then
    raise exception 'TOO_MANY_ORDERS';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := least(greatest(coalesce((v_item->>'quantity')::integer, 1), 1), 20);
    select * into v_product from public.shop_products
     where id = (v_item->>'productId')::bigint and active
     for update;
    if not found then
      raise exception 'PRODUCT_UNAVAILABLE';
    end if;
    if v_product.stock is not null then
      if v_product.stock < v_qty then
        raise exception 'OUT_OF_STOCK';
      end if;
      update public.shop_products set stock = stock - v_qty where id = v_product.id;
    end if;
    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'productId', v_product.id, 'title', v_product.title,
      'unitPrice', v_product.price, 'quantity', v_qty);
  end loop;

  select * into v_mode from public.shop_delivery_modes
   where id = p_delivery_mode_id and active;
  if not found then
    raise exception 'INVALID_DELIVERY';
  end if;
  v_delivery := case when v_mode.free_from is not null and v_subtotal >= v_mode.free_from
                     then 0 else v_mode.price end;

  insert into public.shop_orders
    (first_name, last_name, phone, address, delivery_mode_id, delivery_name,
     delivery_price, items, subtotal, total)
  values
    (p_first_name, p_last_name, p_phone, p_address, v_mode.id, v_mode.name,
     v_delivery, v_lines, v_subtotal, v_subtotal + v_delivery)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'subtotal', v_subtotal,
    'delivery', v_delivery, 'total', v_subtotal + v_delivery,
    'deliveryName', v_mode.name, 'items', v_lines);
end;
$$;
revoke all on function public.shop_place_order(text,text,text,text,bigint,jsonb) from public;
grant execute on function public.shop_place_order(text,text,text,text,bigint,jsonb) to anon, authenticated;

-- Commande annulée -> le stock remonte ; commande réactivée -> le stock redescend
create or replace function public.shop_restock_on_status()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_qty integer;
begin
  for v_item in select * from jsonb_array_elements(new.items) loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if old.status <> 'annulee' and new.status = 'annulee' then
      update public.shop_products set stock = stock + v_qty
       where id = (v_item->>'productId')::bigint and stock is not null;
    elsif old.status = 'annulee' and new.status <> 'annulee' then
      update public.shop_products set stock = greatest(stock - v_qty, 0)
       where id = (v_item->>'productId')::bigint and stock is not null;
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.shop_restock_on_status() from public, anon, authenticated;

drop trigger if exists shop_orders_restock on public.shop_orders;
create trigger shop_orders_restock
  after update of status on public.shop_orders
  for each row when (old.status is distinct from new.status)
  execute function public.shop_restock_on_status();
