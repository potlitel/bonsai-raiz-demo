const usdFormatter = new Intl.NumberFormat('es', {
  style: 'currency',
  currency: 'USD',
});

const dateFormatter = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatUsd(cents: number): string {
  return usdFormatter.format(cents / 100);
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate.length <= 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return dateFormatter.format(date);
}
