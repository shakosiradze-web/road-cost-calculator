export function formatGel(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return (
    new Intl.NumberFormat('ka-GE', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(Number(n)) + ' ₾'
  );
}

export function formatNum(n, maxFrac = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('ka-GE', { maximumFractionDigits: maxFrac, minimumFractionDigits: 0 }).format(
    Number(n),
  );
}

export function todayKa() {
  return new Date().toLocaleDateString('ka-GE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
