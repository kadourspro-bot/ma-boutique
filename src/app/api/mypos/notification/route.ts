// Notification de paiement envoyée par myPOS (URL_Notify), de serveur à serveur.
// C'est la SEULE source qui confirme une commande : la page de retour du navigateur ne suffit pas.
import { getMyPOS, getStoreId } from "@/lib/mypos";
import { updateOrder } from "@/lib/orders";

export const runtime = "nodejs";

const refuse = (reason: string, status = 400) => {
  console.warn("[myPOS] notification refusée :", reason);
  return new Response(reason, { status });
};

export async function POST(req: Request) {
  let formData: FormData;
  try { formData = await req.formData(); } catch { return refuse("Corps illisible"); }

  // 1. Signature RSA vérifiée avec le certificat public myPOS du Configuration Pack
  const n = getMyPOS().validateWebhook(formData);
  if (!n.isValid) return refuse("Signature invalide");
  const sid = n.rawFields["SID"];
  if (sid && sid !== getStoreId()) return refuse("Checkout inconnu");

  if (n.method === "IPCPurchaseNotify") {
    // 2. La commande doit exister et le montant payé doit correspondre exactement
    let mismatch = "";
    const order = await updateOrder(n.orderId, (o) => {
      if (n.currency !== o.currency || Math.round(n.amount * 100) !== o.total) { mismatch = "Montant ou devise incorrects"; return null; }
      if (o.status === "payee") return null; // notification reçue deux fois : rien à refaire
      return { ...o, status: "payee", paidAt: new Date().toISOString(), myposTrnref: n.transactionRef };
    });
    if (!order) return refuse("Commande inconnue");
    // Répondre autre chose que « OK » fait annuler le paiement par myPOS
    if (mismatch) return refuse(mismatch);
    console.info(`[myPOS] commande ${order.id} payée (${n.amount} ${n.currency}, réf. ${n.transactionRef ?? "?"})`);
    // TODO : envoyer ici l'e-mail de confirmation et préparer l'expédition.
    return new Response("OK", { status: 200 });
  }

  if (n.method === "IPCPurchaseRollback" || n.method === "IPCPurchaseCancel") {
    await updateOrder(n.orderId, (o) => (o.status === "annulee" ? null : { ...o, status: "annulee" }));
    console.info(`[myPOS] commande ${n.orderId} annulée (${n.method})`);
    return new Response("OK", { status: 200 });
  }

  // Autres notifications (remboursement…) : signature valide, on accuse réception
  console.info(`[myPOS] notification ${n.method} pour ${n.orderId}`);
  return new Response("OK", { status: 200 });
}
