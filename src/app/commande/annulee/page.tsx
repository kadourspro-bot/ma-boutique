import Link from "next/link";

// Retour quand le client abandonne le paiement sur la page myPOS. Le panier est conservé.
export default function Annulee() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
      <h1 className="font-display text-2xl font-bold title-gradient">Paiement annulé</h1>
      <p className="text-white/70">Aucun montant n&apos;a été débité. Votre panier est toujours là.</p>
      <Link href="/commande" className="btn-neon inline-block rounded-full px-7 py-3">Revenir à la commande</Link>
    </div>
  );
}
