export function buildFilterClause({ startDate, endDate, country, device, linkId } = {}) {
  const conditions = [];
  const params = [];

  if (startDate) {
    params.push(startDate);
    conditions.push(`clicked_at >= $${params.length}::date`);
  }
  if (endDate) {
    params.push(endDate);
    conditions.push(`clicked_at < ($${params.length}::date + INTERVAL '1 day')`);
  }
  if (country && country !== 'all') {
    params.push(country);
    conditions.push(`LOWER(country) = LOWER($${params.length})`);
  }
  if (device && device !== 'all') {
    params.push(device);
    conditions.push(`LOWER(device) = LOWER($${params.length})`);
  }
  if (linkId && linkId !== 'all') {
    params.push(linkId);
    conditions.push(`link_id = $${params.length}::uuid`);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params
  };
}

export function aggregateEvents(rows = []) {
  const byLink = new Map();
  const byCountry = new Map();
  const byDevice = new Map();
  const byDay = new Map();

  for (const row of rows) {
    byLink.set(row.link_title, (byLink.get(row.link_title) || 0) + 1);
    byCountry.set(row.country, (byCountry.get(row.country) || 0) + 1);
    byDevice.set(row.device, (byDevice.get(row.device) || 0) + 1);
    const dayKey = new Date(row.clicked_at).toISOString().slice(0, 10);
    byDay.set(dayKey, (byDay.get(dayKey) || 0) + 1);
  }

  const toSortedArray = (map, labelKey) =>
    Array.from(map.entries())
      .map(([label, clicks]) => ({ [labelKey]: label, clicks }))
      .sort((a, b) => b.clicks - a.clicks);

  return {
    total_clicks: rows.length,
    by_link: toSortedArray(byLink, 'link_title'),
    by_country: toSortedArray(byCountry, 'country'),
    by_device: toSortedArray(byDevice, 'device'),
    by_day: Array.from(byDay.entries())
      .map(([day, clicks]) => ({ day, clicks }))
      .sort((a, b) => a.day.localeCompare(b.day)),
    events: rows
  };
}
