"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Recharge la page toutes les 3 s tant que la notification myPOS n'est pas arrivée.
export default function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
