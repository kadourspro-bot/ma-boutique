// Crée une commande et prépare le paiement myPOS.
// Le navigateur n'envoie que les articles (slug + quantité), la livraison choisie et les coordonnées :
// tous les prix sont recalculés ici à partir du catalogue (src/config/products.ts).
import { randomBytes } from "crypto";
import { getProduct } from "@/config/products";
import { site } from "@/config/site";
import { getMyPOS, getSiteUrl, isTestMode } from "@/lib/mypos";
import { saveOrder, type Order, type OrderLine } from "@/lib/orders";

export const runtime = "nodejs";

const MAX_QTY = 20;
const text = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const euros = (cents: number) => Math.round(cents) / 100;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ error: "Requête invalide." }, { status: 400 }); }

  // 1. Articles : on ne garde que le slug et la quantité, le prix vient du catalogue
  const rawLines = Array.isArray(body.lines) ? body.lines : [];
  const merged = new Map<string, number>();
  for (const l of rawLines) {
    const slug = text((l as { slug?: unknown })?.slug, 80);
    const qty = Number((l as { qty?: unknown })?.qty);
    if (!slug || !Number.isInteger(qty) || qty < 1) continue;
    merged.set(slug, (merged.get(slug) ?? 0) + qty);
  }
  if (merged.size === 0) return Response.json({ error: "Votre panier est vide." }, { status: 400 });

  const lines: OrderLine[] = [];
  for (const [slug, qty] of merged) {
    const p = getProduct(slug);
    if (!p) return Response.json({ error: "Un article de votre panier n'est plus disponible." }, { status: 400 });
    if (qty > MAX_QTY) return Response.json({ error: `Maximum ${MAX_QTY} exemplaires par article.` }, { status: 400 });
    if (typeof p.stock === "number" && qty > p.stock) return Response.json({ error: `Stock insuffisant pour ${p.name}.` }, { status: 400 });
    lines.push({ slug, name: p.name, qty, unitPrice: p.price });
  }

  // 2. Livraison : recalculée côté serveur (offerte au-dessus du seuil)
  const shippingOption = site.shippingOptions.find((o) => o.id === body.shippingId) ?? site.shippingOptions[0];
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const shippingFee = subtotal >= site.freeShippingThreshold ? 0 : shippingOption.fee;
  const total = subtotal + shippingFee;

  // 3. Coordonnées du client
  const c = (body.customer ?? {}) as Record<string, unknown>;
  const customer = {
    email: text(c.email, 120), firstName: text(c.firstName, 60), lastName: text(c.lastName, 60),
    address: text(c.address, 150), zip: text(c.zip, 10), city: text(c.city, 60), phone: text(c.phone, 20) || undefined,
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return Response.json({ error: "E-mail invalide." }, { status: 400 });
  if (!customer.firstName || !customer.lastName || !customer.address || !customer.city) return Response.json({ error: "Merci de remplir toutes les coordonnées." }, { status: 400 });
  if (!/^(?:0[1-9]|[1-8][0-9]|9[0-5])[0-9]{3}$/.test(customer.zip)) return Response.json({ error: "Livraison uniquement en France métropolitaine." }, { status: 400 });

  // 4. Enregistrement de la commande « en attente » puis signature du paiement
  const id = `LUN-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const order: Order = {
    id, status: "en_attente", lines, shippingId: shippingOption.id, shippingLabel: shippingOption.label,
    shippingFee, total, currency: "EUR", customer, createdAt: new Date().toISOString(),
  };

  try {
    const mypos = getMyPOS();
    const siteUrl = getSiteUrl(req);
    const items = lines.map((l) => ({ article: l.name, quantity: l.qty, price: euros(l.unitPrice), amount: euros(l.unitPrice * l.qty) }));
    if (shippingFee > 0) items.push({ article: `Livraison – ${shippingOption.label}`, quantity: 1, price: euros(shippingFee), amount: euros(shippingFee) });

    const fields = mypos.generatePurchaseFields({ items }, id, {
      currency: "EUR",
      language: "FR",
      urlOk: `${siteUrl}/commande/merci?commande=${encodeURIComponent(id)}`,
      urlCancel: `${siteUrl}/commande/annulee?commande=${encodeURIComponent(id)}`,
      urlNotify: `${siteUrl}/api/mypos/notification`,
      paymentParametersRequired: 3, // le client ne saisit que sa carte : ses coordonnées sont déjà connues
      customerEmail: customer.email,
      customerFirstNames: customer.firstName,
      customerFamilyName: customer.lastName,
      customerCountry: "FRA",
      customerCity: customer.city,
      customerZIPCode: customer.zip,
      customerAddress: customer.address,
      ...(customer.phone ? { customerPhone: customer.phone } : {}),
    });

    await saveOrder(order);
    return Response.json({ checkoutUrl: mypos.checkoutUrl, fields });
  } catch (err) {
    console.error("[commande] préparation du paiement impossible :", err instanceof Error ? err.message : err);
    const detail = isTestMode() && err instanceof Error ? ` (test : ${err.message})` : "";
    return Response.json({ error: `Le paiement est momentanément indisponible. Réessayez dans quelques minutes.${detail}` }, { status: 503 });
  }
}
