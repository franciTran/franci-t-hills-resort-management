export default function formatCurrency(amount, currency) {
  if (amount == null || !currency) return null;
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));
}
