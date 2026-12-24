const usdFormatter = new Intl.NumberFormat('es', {
  style: 'currency',
  currency: 'USD',
});

export function formatUsd(cents: number): string {
  return usdFormatter.format(cents / 100);
}
