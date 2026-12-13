export function formatLocalTripTime(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function readTripDates(params) {
  const start = params.get('start');
  const end = params.get('end');
  const isLocalTime = (value) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value ?? '') &&
    Number.isFinite(new Date(value).getTime());
  if (!isLocalTime(start) || !isLocalTime(end) || new Date(end) <= new Date(start)) return null;
  return { start, end };
}
