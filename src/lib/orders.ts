// Fichier technique (serveur uniquement) : enregistrement des commandes.
// - En ligne (Vercel) : base Redis Upstash, si les variables KV_REST_API_URL / KV_REST_API_TOKEN
//   (ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN) sont présentes.
// - Sur ton PC : simple fichier JSON dans .data/orders.json.
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { Redis } from "@upstash/redis";

export type OrderStatus = "en_attente" | "payee" | "annulee";
export type OrderLine = { slug: string; name: string; qty: number; unitPrice: number }; // centimes
export type Order = {
  id: string;
  status: OrderStatus;
  lines: OrderLine[];
  shippingId: string;
  shippingLabel: string;
  shippingFee: number; // centimes
  total: number; // centimes
  currency: "EUR";
  customer: { email: string; firstName: string; lastName: string; address: string; zip: string; city: string; phone?: string };
  createdAt: string;
  paidAt?: string;
  myposTrnref?: string;
};

const FILE = path.join(process.cwd(), ".data", "orders.json");
let queue: Promise<unknown> = Promise.resolve();

async function readAll(): Promise<Record<string, Order>> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return {}; }
}
async function writeAll(orders: Record<string, Order>) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(orders, null, 2));
  await fs.rename(tmp, FILE);
}
// Les écritures passent l'une après l'autre pour ne rien perdre.
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

const redisUrl = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;
const key = (id: string) => `commande:${id}`;

export async function getOrder(id: string): Promise<Order | undefined> {
  if (redis) return (await redis.get<Order>(key(id))) ?? undefined;
  return (await readAll())[id];
}

export async function saveOrder(order: Order) {
  if (redis) { await redis.set(key(order.id), order); return; }
  await locked(async () => { const all = await readAll(); all[order.id] = order; await writeAll(all); });
}

// Applique un changement à une commande. `change` renvoie null pour ne rien modifier.
export async function updateOrder(id: string, change: (o: Order) => Order | null): Promise<Order | undefined> {
  if (redis) {
    // Verrou court pour éviter que deux notifications myPOS simultanées se chevauchent
    const lock = `verrou:${id}`;
    for (let i = 0; i < 20 && !(await redis.set(lock, 1, { nx: true, px: 5000 })); i++) await new Promise((r) => setTimeout(r, 150));
    try {
      const current = await redis.get<Order>(key(id));
      if (!current) return undefined;
      const next = change(current);
      if (next) await redis.set(key(id), next);
      return next ?? current;
    } finally {
      await redis.del(lock);
    }
  }
  return locked(async () => {
    const all = await readAll();
    const current = all[id];
    if (!current) return undefined;
    const next = change(current);
    if (next) { all[id] = next; await writeAll(all); }
    return next ?? current;
  });
}
