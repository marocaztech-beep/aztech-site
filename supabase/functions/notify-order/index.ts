// Envoie un message WhatsApp (via CallMeBot) à chaque nouvelle commande.
// Appelée par le trigger SQL "shop_orders_notify" avec { order_id }.
// Sécurité : la fonction ne prend que l'identifiant ; le texte vient de la base,
// et chaque commande ne peut être notifiée qu'une seule fois (colonne notified_at).
import { createClient } from "jsr:@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const dh = (value: number | string) => `${Number(value).toLocaleString("fr-MA")} DH`;

Deno.serve(async (req) => {
  const apiKey = Deno.env.get("CALLMEBOT_APIKEY");
  const phone = Deno.env.get("CALLMEBOT_PHONE");
  if (!apiKey || !phone) return json({ ok: false, error: "secrets_missing" });

  let orderId: unknown;
  try {
    ({ order_id: orderId } = await req.json());
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  if (!Number.isInteger(orderId)) return json({ ok: false, error: "bad_request" }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // On "réserve" la commande : si elle est déjà notifiée, on ne fait rien.
  const { data: order, error } = await db
    .from("shop_orders")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", orderId)
    .is("notified_at", null)
    .select("*")
    .maybeSingle();
  if (error) return json({ ok: false, error: error.message }, 500);
  if (!order) return json({ ok: true, skipped: true });

  const lines = (order.items as Array<{ title: string; quantity: number }>)
    .map((item) => `- ${item.title} x ${item.quantity}`);
  const text = [
    `🛒 Nouvelle commande N° ${order.id}`,
    `${order.first_name} ${order.last_name}`,
    `Tél : ${order.phone}`,
    `Adresse : ${order.address}`,
    ...lines,
    `Livraison : ${order.delivery_name} (${Number(order.delivery_price) ? dh(order.delivery_price) : "gratuite"})`,
    `Total : ${dh(order.total)}`,
    ``,
    `Admin : https://www.aztechma.ma/admin`,
  ].join("\n");

  const url = "https://api.callmebot.com/whatsapp.php?" + new URLSearchParams({ phone, text, apikey: apiKey });
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`CallMeBot ${response.status}: ${(await response.text()).slice(0, 200)}`);
    return json({ ok: true });
  } catch (e) {
    // échec : on libère la commande pour qu'elle puisse être renotifiée
    await db.from("shop_orders").update({ notified_at: null }).eq("id", orderId);
    console.error("notify-order failed:", String(e));
    return json({ ok: false, error: "send_failed" }, 502);
  }
});
