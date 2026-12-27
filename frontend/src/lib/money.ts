/** "$48,000" */
export const money = (dollars: number) => `$${dollars.toLocaleString('en-US')}`

/** "$950", "$48k" or "$2.26M", for charts. */
export function compactMoney(dollars: number) {
  if (dollars >= 999_500) return `$${(dollars / 1_000_000).toFixed(2)}M`
  if (dollars >= 1000) return `$${Math.round(dollars / 1000)}k`
  return money(dollars)
}

/** Value times probability, rounded once at the end with halves up, as the backend does. */
export function expectedRevenue(deals: { value: number; probability: number }[]) {
  return Math.round(deals.reduce((total, deal) => total + deal.value * deal.probability, 0) / 100)
}
