import { db } from './db.js';
import { debts } from './store.js';

export interface AgingBucket {
  bucket: '0-7' | '8-30' | '31-60' | '60+';
  count: number;
  totalOutstanding: number;
}

function bucketFromDays(days: number): AgingBucket['bucket'] {
  if (days <= 7) return '0-7';
  if (days <= 30) return '8-30';
  if (days <= 60) return '31-60';
  return '60+';
}

export async function getDebtAging(): Promise<AgingBucket[]> {
  const seed: Record<AgingBucket['bucket'], AgingBucket> = {
    '0-7': { bucket: '0-7', count: 0, totalOutstanding: 0 },
    '8-30': { bucket: '8-30', count: 0, totalOutstanding: 0 },
    '31-60': { bucket: '31-60', count: 0, totalOutstanding: 0 },
    '60+': { bucket: '60+', count: 0, totalOutstanding: 0 },
  };

  if (!db) {
    for (const d of debts) {
      const days = Math.max(0, Math.floor((Date.now() - new Date(d.createdAt).getTime()) / 86400000));
      const b = bucketFromDays(days);
      seed[b].count += 1;
      seed[b].totalOutstanding = Number((seed[b].totalOutstanding + d.outstandingAmount).toFixed(2));
    }
    return Object.values(seed);
  }

  const rs = await db.query(
    `SELECT
      CASE
        WHEN EXTRACT(DAY FROM (NOW() - created_at)) <= 7 THEN '0-7'
        WHEN EXTRACT(DAY FROM (NOW() - created_at)) <= 30 THEN '8-30'
        WHEN EXTRACT(DAY FROM (NOW() - created_at)) <= 60 THEN '31-60'
        ELSE '60+'
      END AS bucket,
      COUNT(*)::int AS count,
      COALESCE(SUM(outstanding_amount),0)::numeric AS total
    FROM debts
    WHERE status <> 'paid'
    GROUP BY 1`
  );

  for (const row of rs.rows) {
    const b = row.bucket as AgingBucket['bucket'];
    seed[b] = { bucket: b, count: Number(row.count), totalOutstanding: Number(row.total) };
  }
  return Object.values(seed);
}
