import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Category, CostCentre, Schema } from './model';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CENTRES_SPEC: {
  code: string;
  name: string;
  category: Category;
  ownerSub: string;
  ownerName: string;
  lines: { name: string; qty: number; price: number }[];
}[] = [
  {
    code: 'CLD-01',
    name: 'Core Cloud Compute',
    category: 'cloud',
    ownerSub: 'demo-user',
    ownerName: 'Sam Taylor',
    lines: [
      { name: 'GPU Clusters', qty: 40, price: 420 },
      { name: 'Storage Tiers', qty: 120, price: 85 },
      { name: 'Egress Bandwidth', qty: 60, price: 65 },
    ],
  },
  {
    code: 'CLD-02',
    name: 'Analytics Warehouse',
    category: 'cloud',
    ownerSub: 'demo-owner-2',
    ownerName: 'Priya Nair',
    lines: [
      { name: 'Compute Units', qty: 80, price: 190 },
      { name: 'Snapshot Archive', qty: 50, price: 40 },
    ],
  },
  {
    code: 'LIC-01',
    name: 'Enterprise SaaS Seats',
    category: 'licences',
    ownerSub: 'demo-user',
    ownerName: 'Sam Taylor',
    lines: [
      { name: 'Core Productivity', qty: 240, price: 48 },
      { name: 'BI Pro Seats', qty: 95, price: 62 },
    ],
  },
  {
    code: 'LIC-02',
    name: 'Security & Observability',
    category: 'licences',
    ownerSub: 'demo-owner-2',
    ownerName: 'Priya Nair',
    lines: [
      { name: 'SIEM Ingest TB', qty: 18, price: 780 },
      { name: 'APM Hosts', qty: 65, price: 110 },
    ],
  },
  {
    code: 'PPL-01',
    name: 'Platform Engineering',
    category: 'people',
    ownerSub: 'demo-user',
    ownerName: 'Sam Taylor',
    lines: [
      { name: 'Principal Engineers', qty: 4, price: 14500 },
      { name: 'Senior Engineers', qty: 8, price: 11200 },
      { name: 'Associate Engineers', qty: 6, price: 7400 },
    ],
  },
  {
    code: 'PPL-02',
    name: 'Data Operations',
    category: 'people',
    ownerSub: 'demo-owner-2',
    ownerName: 'Priya Nair',
    lines: [
      { name: 'Data Analysts', qty: 7, price: 8800 },
      { name: 'Data Stewards', qty: 4, price: 7600 },
    ],
  },
  {
    code: 'VND-01',
    name: 'Managed Support Partners',
    category: 'vendors',
    ownerSub: 'demo-user',
    ownerName: 'Sam Taylor',
    lines: [
      { name: 'Tier-2 Retainer', qty: 1, price: 18500 },
      { name: 'After-Hours Calls', qty: 24, price: 210 },
    ],
  },
  {
    code: 'VND-02',
    name: 'External Audit & Advisory',
    category: 'vendors',
    ownerSub: 'demo-owner-2',
    ownerName: 'Priya Nair',
    lines: [
      { name: 'Compliance Review', qty: 10, price: 1400 },
      { name: 'Pen-Test Days', qty: 5, price: 1600 },
    ],
  },
  {
    code: 'TRV-01',
    name: 'Customer Field Travel',
    category: 'travel',
    ownerSub: 'demo-user',
    ownerName: 'Sam Taylor',
    lines: [
      { name: 'Flights', qty: 18, price: 540 },
      { name: 'Lodging Nights', qty: 32, price: 240 },
    ],
  },
  {
    code: 'TRV-02',
    name: 'Regional Summit Travel',
    category: 'travel',
    ownerSub: 'demo-owner-2',
    ownerName: 'Priya Nair',
    lines: [
      { name: 'Rail & Air', qty: 12, price: 420 },
      { name: 'Venue & Meals', qty: 12, price: 190 },
    ],
  },
  {
    code: 'TRN-01',
    name: 'Cloud Certifications',
    category: 'training',
    ownerSub: 'demo-user',
    ownerName: 'Sam Taylor',
    lines: [
      { name: 'Exam Vouchers', qty: 25, price: 280 },
      { name: 'Lab Subscriptions', qty: 30, price: 110 },
    ],
  },
  {
    code: 'TRN-02',
    name: 'Leadership Workshops',
    category: 'training',
    ownerSub: 'demo-owner-2',
    ownerName: 'Priya Nair',
    lines: [
      { name: 'Facilitator Days', qty: 4, price: 2200 },
      { name: 'Course Materials', qty: 20, price: 95 },
    ],
  },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const rand = mulberry32(12062026);
  const year = ctx.now.getUTCFullYear();
  const cRepo = store.repo('CostCentre');
  const bRepo = store.repo('BudgetLine');
  const aRepo = store.repo('ActualLine');
  const nRepo = store.repo('VarianceNote');
  const rRepo = store.repo('Reforecast');

  const centres: CostCentre[] = [];
  for (const spec of CENTRES_SPEC) {
    const c = await cRepo.create({
      code: spec.code,
      name: spec.name,
      category: spec.category,
      ownerSub: spec.ownerSub,
      ownerName: spec.ownerName,
    });
    centres.push(c);
  }

  for (let cIdx = 0; cIdx < centres.length; cIdx++) {
    const centre = centres[cIdx];
    const spec = CENTRES_SPEC[cIdx];

    for (let m = 1; m <= 12; m++) {
      const monthIso = `${year}-${String(m).padStart(2, '0')}-01T00:00:00.000Z`;
      let monthActualTotal = 0;

      for (let lIdx = 0; lIdx < spec.lines.length; lIdx++) {
        const line = spec.lines[lIdx];
        await bRepo.create({
          centreId: centre.id,
          lineName: line.name,
          month: monthIso,
          plannedQty: line.qty,
          plannedPrice: line.price,
        });

        let aq = line.qty;
        let ap = line.price;

        if (centre.code === 'CLD-01' && m >= 7) {
          // Price-driven overspend on cloud
          ap = Math.round(line.price * (lIdx === 0 ? 1.24 : 1.05));
        } else if (centre.code === 'LIC-01' && m >= 6) {
          // Volume-driven overspend on licences
          aq = Math.round(line.qty * (lIdx === 0 ? 1.18 : 1.12));
        } else if (centre.code === 'PPL-01' && m >= 8) {
          // Mix shift in people (more principal, fewer associate, same total headcount)
          if (lIdx === 0) aq = line.qty + 2;
          if (lIdx === 2) aq = Math.max(1, line.qty - 2);
        } else if (centre.code === 'VND-02') {
          // Timing variance: spikes in month 5, reverses in months 6-7
          if (m === 5) aq = Math.round(line.qty * 1.45);
          if (m === 6) aq = Math.round(line.qty * 0.78);
          if (m === 7) aq = Math.round(line.qty * 0.77);
        } else if (centre.code === 'TRV-01' && m >= 9) {
          // Favourable underspend offset
          aq = Math.round(line.qty * 0.82);
        } else {
          // Mild deterministic noise within 2%
          const noise = 0.985 + rand() * 0.03;
          ap = Math.round(line.price * noise * 100) / 100;
        }

        await aRepo.create({
          centreId: centre.id,
          lineName: line.name,
          month: monthIso,
          actualQty: aq,
          actualPrice: ap,
        });
        monthActualTotal += aq * ap;
      }

      // Reforecast series: 5 consecutive months of padding on CLD-02 (months 6..10)
      if (centre.code === 'CLD-02' && m >= 6 && m <= 10) {
        await rRepo.create({
          centreId: centre.id,
          madeOn: `${year}-${String(Math.max(1, m - 1)).padStart(2, '0')}-15T00:00:00.000Z`,
          month: monthIso,
          forecastAmount: Math.round(monthActualTotal * 1.11),
          ownerSub: centre.ownerSub,
        });
      } else if (cIdx < 4 && m >= 7 && m <= 11) {
        await rRepo.create({
          centreId: centre.id,
          madeOn: `${year}-${String(m - 1).padStart(2, '0')}-15T00:00:00.000Z`,
          month: monthIso,
          forecastAmount: Math.round(monthActualTotal * (0.97 + rand() * 0.06)),
          ownerSub: centre.ownerSub,
        });
      }
    }
  }

  // Add variance notes for some material months, leaving ~9 material months unexplained
  const noteSeeds: { code: string; month: string; kind: 'price' | 'volume' | 'mix' | 'timing'; explanation: string }[] = [
    {
      code: 'CLD-01',
      month: `${year}-07-01T00:00:00.000Z`,
      kind: 'price',
      explanation: 'Spot GPU instance pricing jumped 24% after regional capacity tightening.',
    },
    {
      code: 'CLD-01',
      month: `${year}-08-01T00:00:00.000Z`,
      kind: 'price',
      explanation: 'Reserved instance commitment pending procurement sign-off; on-demand rates applied.',
    },
    {
      code: 'LIC-01',
      month: `${year}-06-01T00:00:00.000Z`,
      kind: 'volume',
      explanation: 'Summer contractor onboarding added 43 productivity seats ahead of annual true-up.',
    },
    {
      code: 'PPL-01',
      month: `${year}-08-01T00:00:00.000Z`,
      kind: 'mix',
      explanation: 'Two principal hires filled open associate reqs for the migration milestone.',
    },
    {
      code: 'VND-02',
      month: `${year}-05-01T00:00:00.000Z`,
      kind: 'timing',
      explanation: 'Annual compliance audit field work pulled forward from June into May.',
    },
  ];

  for (const ns of noteSeeds) {
    const c = centres.find((x) => x.code === ns.code);
    if (!c) continue;
    await nRepo.create({
      centreId: c.id,
      month: ns.month,
      kind: ns.kind,
      explanation: ns.explanation,
      authorSub: c.ownerSub,
      authorName: c.ownerName,
    });
  }
}
