"use client";
import { useSiteCurrency } from "@/components/providers/site-currency";
import { useExchangeRates } from "@/components/exchange/use-exchange-rates";
import { tourMoney } from "@/lib/pricing/tour-money";
export function useTourMoney() {
  const { unit } = useSiteCurrency();
  const { rates } = useExchangeRates();
  return (amount: number, currency?: string | null) => tourMoney(amount, currency, unit, rates);
}
