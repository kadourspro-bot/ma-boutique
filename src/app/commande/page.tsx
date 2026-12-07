"use client";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { getProduct, formatPrice } from "@/lib/products";
import { site } from "@/config/site";
import { useEffect } from "react";

// Checkout en une seule page. Le paiement passe par myPOS : le serveur (src/app/api/commande)
// recalcule les prix, puis le client est envoyé sur la page de paiement sécurisée myPOS.
type ShippingOption = (typeof site.shippingOptions)[number];

export default function Commande() {
  const { lines, subtotal, ordered, setOrdered } = useCart();
  useEffect(() => () => setOrdered(false), [setOrdered]); // en quittant la page, la lune revient
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [shippingOption, setShippingOption] = useState<ShippingOption>(site.shippingOptions[0]);
  const shipping = subtotal >= site.freeShippingThreshold ? 0 : shippingOption.fee;
  const total = subtotal + shipping;

  // Envoie le panier au serveur, puis redirige vers la page de paiement myPOS
  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    try {
      const res = await fetch("/api/commande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ slug: l.slug, qty: l.qty })),
          shippingId: shippingOption.id,
          customer: { email: v("email"), firstName: v("firstName"), lastName: v("lastName"), address: v("address"), zip: v("zip"), city: v("city"), phone: v("phone") },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Le paiement n'a pas pu démarrer.");
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.checkoutUrl;
      for (const [name, value] of Object.entries(data.fields as Record<string, string>)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le paiement n'a pas pu démarrer.");
      setSending(false);
    }
  }
  if (lines.length === 0) return <div className="max-w-xl mx-auto px-4 py-20 text-center"><p>Votre panier est vide.</p></div>;
  const field = "mt-1 w-full rounded-xl border border-silver/20 bg-night/60 px-3 py-2.5 outline-none focus:border-brand focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--lilac)_25%,transparent)]";
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 grid gap-10 md:grid-cols-[1fr_360px]" style={{ opacity: ordered ? 0 : 1, transition: "opacity 1s ease" }}>
      <form onSubmit={pay} className="glass rounded-3xl p-6 space-y-4">
        <h1 className="font-display text-2xl font-bold title-gradient">Finaliser la commande</h1>
        <p className="text-sm text-white/60">Pas besoin de créer de compte.</p>
        <label className="block"><span className="text-sm font-medium">E-mail</span><input required name="email" type="email" autoComplete="email" className={field} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="text-sm font-medium">Prénom</span><input required name="firstName" autoComplete="given-name" className={field} /></label>
          <label><span className="text-sm font-medium">Nom</span><input required name="lastName" autoComplete="family-name" className={field} /></label>
        </div>
        <p className="text-xs text-white/60">Livraison disponible pour le moment en France métropolitaine uniquement.</p>
        <label className="block"><span className="text-sm font-medium">Adresse</span><input required name="address" autoComplete="street-address" className={field} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="text-sm font-medium">Code postal</span><input required name="zip" inputMode="numeric" pattern="(?:0[1-9]|[1-8][0-9]|9[0-5])[0-9]{3}" title="La livraison est disponible uniquement en France métropolitaine pour le moment." autoComplete="postal-code" className={field} /></label>
          <label><span className="text-sm font-medium">Ville</span><input required name="city" autoComplete="address-level2" className={field} /></label>
        </div>
        <label className="block"><span className="text-sm font-medium">Téléphone (pour le transporteur)</span><input name="phone" type="tel" autoComplete="tel" className={field} /></label>
        <fieldset className="space-y-2"><legend className="text-sm font-medium">Livraison</legend>
          {site.shippingOptions.map((option) => (
            <label key={option.id} className="flex items-center gap-2 border border-silver/20 rounded-xl p-3 has-[:checked]:border-brand has-[:checked]:bg-brand/10 cursor-pointer accent-[var(--lilac)]">
              <input type="radio" name="ship" checked={shippingOption.id === option.id} onChange={() => setShippingOption(option)} />
              <span className="flex-1">{option.label}</span>
              <span>{subtotal >= site.freeShippingThreshold ? "Offerte" : formatPrice(option.fee)}</span>
            </label>
          ))}
        </fieldset>
        <label className="flex gap-2 text-sm"><input required type="checkbox" /> J&apos;accepte les CGV.</label>
        {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
        <button disabled={sending} className="btn-neon w-full rounded-full py-3.5 disabled:opacity-60">{sending ? "Redirection vers le paiement…" : `Payer ${formatPrice(total)}`}</button>
        <p className="text-xs text-center text-white/60">Paiement sécurisé par myPOS : vos données bancaires ne passent pas par notre site.</p>
      </form>
      <aside className="glass rounded-3xl p-5 h-fit space-y-3 md:sticky md:top-32">
        <h2 className="font-semibold">Récapitulatif</h2>
        {lines.map((l) => { const p = getProduct(l.slug); return p && <div key={l.slug} className="flex justify-between text-sm"><span>{l.qty} × {p.name}</span><span>{formatPrice(p.price * l.qty)}</span></div>; })}
        <hr className="border-white/10" />
        <div className="flex justify-between text-sm"><span>Sous-total</span><span>{formatPrice(subtotal)}</span></div>
        <div className="flex justify-between text-sm"><span>Livraison</span><span>{shipping === 0 ? "Offerte" : formatPrice(shipping)}</span></div>
        <details className="text-sm"><summary className="cursor-pointer">Vous avez un code promo ?</summary><input className={`${field} mt-2`} placeholder="CODE" /></details>
        <div className="flex justify-between font-display text-lg text-brand"><span>Total</span><span>{formatPrice(total)}</span></div>
      </aside>
    </div>
  );
}
