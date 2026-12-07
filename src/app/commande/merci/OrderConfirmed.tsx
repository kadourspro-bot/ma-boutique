"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import PlanetArrival from "@/components/PlanetArrival";

// Paiement confirmé par myPOS : on vide le panier et on joue l'animation de la planète.
export default function OrderConfirmed() {
  const { clear, setOrdered } = useCart();
  useEffect(() => {
    clear();
    setOrdered(true);
    return () => setOrdered(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <PlanetArrival />;
}
