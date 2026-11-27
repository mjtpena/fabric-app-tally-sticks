/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-admin', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Finance partner' },
  { sub: 'demo-user', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Cost centre owner' },
];

export const config: AppConfig<Schema> = {
  appId: 'tally-sticks',
  title: 'Tally Sticks',
  tagline: 'budget variance post-mortem',
  accent: 'blue',
  logoPaths: [
    'M7 3v18',
    'M17 3v18',
    'M7 8h4',
    'M7 13h4',
    'M13 10h4',
    'M13 15h4',
    'M11 3v18',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Tally Rack', end: true },
    { to: '/survey', label: 'Survey' },
    { to: '/manifest', label: 'Cargo manifest' },
    { to: '/harbour', label: 'Harbour master' },
    { to: '/reforecast', label: 'Reforecast' },
    { to: '/report', label: 'Post-voyage report' },
    { to: '/about', label: 'About' },
  ],
};
