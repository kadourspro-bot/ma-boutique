// Page de retour après le paiement. Elle ne confirme rien elle-même :
// elle affiche l'état enregistré par la notification myPOS (src/app/api/mypos/notification).
import { getOrder } from "@/lib/orders";
import OrderConfirmed from "./OrderConfirmed";
import AutoRefresh from "./AutoRefresh";

export const dynamic = "force-dynamic";

export default async function Merci({ searchParams }: { searchParams: Promise<{ commande?: string }> }) {
  const { commande } = await searchParams;
  const order = commande ? await getOrder(commande) : undefined;

  if (order?.status === "payee") return <OrderConfirmed />;

  const box = "max-w-xl mx-auto px-4 py-20 text-center space-y-4";
  if (!order) return <div className={box}><p>Commande introuvable.</p></div>;
  if (order.status === "annulee") return <div className={box}><p>Ce paiement a été annulé. Votre panier est toujours disponible.</p></div>;
  return (
    <div className={box} role="status">
      <AutoRefresh />
      <h1 className="font-display text-2xl font-bold title-gradient">Paiement en cours de confirmation…</h1>
      <p className="text-white/70">Nous attendons la confirmation de myPOS pour la commande {order.id}. Cette page se met à jour toute seule.</p>
    </div>
  );
}
