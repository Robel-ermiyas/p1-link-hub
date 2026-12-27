import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFilterClause, aggregateEvents } from '../src/reports.js';

test('buildFilterClause generates parameterized SQL safely', () => {
  const result = buildFilterClause({
    startDate: '2026-12-01',
    endDate: '2026-12-14',
    country: 'Ethiopia',
    device: 'mobile'
  });
  assert.match(result.whereSql, /clicked_at >= \$1::date/);
  assert.match(result.whereSql, /LOWER\(country\) = LOWER\(\$3\)/);
  assert.deepEqual(result.params, ['2026-12-01', '2026-12-14', 'Ethiopia', 'mobile']);
});

test('aggregateEvents groups clicks by link, country, device, and day', () => {
  const rows = [
    { link_title: 'GitHub', country: 'Ethiopia', device: 'desktop', clicked_at: '2026-12-10T10:00:00Z' },
    { link_title: 'GitHub', country: 'Germany', device: 'mobile', clicked_at: '2026-12-10T12:00:00Z' },
    { link_title: 'LinkedIn', country: 'Ethiopia', device: 'desktop', clicked_at: '2026-12-11T09:00:00Z' }
  ];
  const summary = aggregateEvents(rows);

  assert.equal(summary.total_clicks, 3);
  assert.equal(summary.by_link[0].link_title, 'GitHub');
  assert.equal(summary.by_link[0].clicks, 2);
  assert.equal(summary.by_country[0].country, 'Ethiopia');
  assert.equal(summary.by_device[0].device, 'desktop');
  assert.equal(summary.by_day.length, 2);
});
