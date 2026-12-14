// Dates are worked out at build time, so "2h ago" is relative to the last deploy.
// Anything older than a week shows as a plain date to avoid going stale.
export function relativeDate(date: Date, now = new Date()) {
  const days = Math.floor((now.valueOf() - date.valueOf()) / 86_400_000);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return fullDate(date, { short: date.getUTCFullYear() === now.getUTCFullYear() });
}

export function fullDate(date: Date, { short = false } = {}) {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(short ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  });
}
