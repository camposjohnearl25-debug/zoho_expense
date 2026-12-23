import { format, formatDistanceToNow, parseISO, differenceInDays } from 'date-fns';

export function formatMonoDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd MMM yyyy').toUpperCase();
  } catch {
    return iso;
  }
}

export function formatProseDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'd MMM yyyy');
  } catch {
    return iso;
  }
}

export function formatRelativeShort(iso?: string | null): string {
  if (!iso) return '—';
  try {
    const raw = formatDistanceToNow(parseISO(iso), { addSuffix: false });
    return raw
      .replace('about ', '')
      .replace('less than a minute', 'now')
      .replace(' minutes', 'm')
      .replace(' minute', 'm')
      .replace(' hours', 'h')
      .replace(' hour', 'h')
      .replace(' days', 'd')
      .replace(' day', 'd')
      .replace(' months', 'mo')
      .replace(' month', 'mo')
      .toUpperCase();
  } catch {
    return '—';
  }
}

export function formatTimestamp(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd MMM · HH:mm:ss').toUpperCase();
  } catch {
    return iso;
  }
}

export function daysAgo(iso?: string | null): number {
  if (!iso) return 0;
  try {
    return Math.max(0, differenceInDays(new Date(), parseISO(iso)));
  } catch {
    return 0;
  }
}

export function isOverdue(dueIso?: string | null): boolean {
  if (!dueIso) return false;
  try {
    return parseISO(dueIso).getTime() < Date.now();
  } catch {
    return false;
  }
}
